
"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

function field(form: FormData, name: string, max = 200) {
  return String(form.get(name) ?? "").trim().slice(0, max);
}

async function authorize(workspaceId: string) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: workspace, error } = await supabase
    .from("workspaces")
    .select("id, owner_id")
    .eq("id", workspaceId)
    .maybeSingle();

  if (error || !workspace || workspace.owner_id !== user.id) {
    throw new Error("You do not have management permissions.");
  }

  return { supabase, user };
}

export async function manageWorkspace(
  workspaceId: string,
  form: FormData
) {
  const { supabase, user } = await authorize(workspaceId);
  const action = field(form, "action");
  const tab = field(form, "tab");

  const safeTab = ["staff", "departments", "logbooks"].includes(tab)
    ? tab
    : "staff";

  const path = `/dashboard/workspace/${workspaceId}/manage`;

  try {
    switch (action) {
      case "addStaff": {
        const discordId = field(form, "discordId", 20);

        if (!/^\d{17,20}$/.test(discordId)) {
          throw new Error("Enter a valid Discord user ID.");
        }

        const { error } = await supabase.rpc(
          "add_workspace_staff",
          {
            target_workspace: workspaceId,
            target_discord_id: discordId,
            staff_title: field(form, "title", 80),
          }
        );

        if (error) throw error;
        break;
      }

      case "updateStaff": {
        const memberId = field(form, "memberId");
        const title = field(form, "title", 80);
        const status = field(form, "status");

        if (!title) throw new Error("A staff title is required.");

        if (!["active", "inactive", "departed"].includes(status)) {
          throw new Error("Invalid staff status.");
        }

        const { data: member, error: lookupError } = await supabase
          .from("workspace_members")
          .select("id, user_id")
          .eq("id", memberId)
          .eq("workspace_id", workspaceId)
          .single();

        if (lookupError) throw lookupError;

        if (member.user_id === user.id) {
          throw new Error("The workspace owner cannot be modified.");
        }

        const { error } = await supabase
          .from("workspace_members")
          .update({ title, status })
          .eq("id", memberId)
          .eq("workspace_id", workspaceId);

        if (error) throw error;
        break;
      }

      case "createDepartment":
      case "updateDepartment": {
        const name = field(form, "name", 80);
        const color = field(form, "color", 7);

        if (!name) throw new Error("Enter a department name.");

        if (!/^#[0-9a-fA-F]{6}$/.test(color)) {
          throw new Error("Invalid department color.");
        }

        const values = {
          name,
          description: field(form, "description", 1000),
          color,
        };

        if (action === "createDepartment") {
          const { error } = await supabase
            .from("departments")
            .insert({
              ...values,
              workspace_id: workspaceId,
            });

          if (error) throw error;
        } else {
          const { error } = await supabase
            .from("departments")
            .update({
              ...values,
              archived: form.get("archived") === "on",
            })
            .eq("id", field(form, "departmentId"))
            .eq("workspace_id", workspaceId);

          if (error) throw error;
        }

        break;
      }

      case "assignStaff":
      case "removeAssignment": {
        const departmentId = field(form, "departmentId");
        const memberId = field(form, "memberId");

        const { data: department, error: departmentError } =
          await supabase
            .from("departments")
            .select("id, archived")
            .eq("id", departmentId)
            .eq("workspace_id", workspaceId)
            .single();

        if (departmentError || !department) {
          throw new Error("Department not found.");
        }

        if (action === "removeAssignment") {
          const { error } = await supabase
            .from("department_members")
            .delete()
            .eq("department_id", departmentId)
            .eq("member_id", memberId);

          if (error) throw error;
          break;
        }

        if (department.archived) {
          throw new Error("This department is archived.");
        }

        const { data: member, error: memberError } =
          await supabase
            .from("workspace_members")
            .select("id")
            .eq("id", memberId)
            .eq("workspace_id", workspaceId)
            .eq("status", "active")
            .single();

        if (memberError || !member) {
          throw new Error("Select an active staff member.");
        }

        const { error } = await supabase
          .from("department_members")
          .upsert(
            {
              department_id: departmentId,
              member_id: memberId,
              is_lead: form.get("isLead") === "on",
            },
            { onConflict: "department_id,member_id" }
          );

        if (error) throw error;
        break;
      }

      case "createCategory": {
        const name = field(form, "name", 80);
        const color = field(form, "color", 7);

        if (!name) throw new Error("Enter a category name.");

        if (!/^#[0-9a-fA-F]{6}$/.test(color)) {
          throw new Error("Invalid category color.");
        }

        const { error } = await supabase
          .from("logbook_categories")
          .insert({
            workspace_id: workspaceId,
            name,
            color,
          });

        if (error) throw error;
        break;
      }

      case "createRecord": {
        const memberId = field(form, "memberId");
        const title = field(form, "title", 150);
        const details = field(form, "details", 4000);
        const entryType = field(form, "entryType", 80);
        const categoryId = field(form, "categoryId");

        if (!title || !details || !entryType || !memberId) {
          throw new Error("Complete all required record fields.");
        }

        const { error } = await supabase
          .from("logbook_entries")
          .insert({
            workspace_id: workspaceId,
            subject_member_id: memberId,
            actor_user_id: user.id,
            entry_type: entryType,
            title,
            details,
            category_id: categoryId || null,
          });

        if (error) throw error;
        break;
      }

      default:
        throw new Error("Unknown management action.");
    }
  } catch (error) {
    console.error("[Afterglow] Management action failed", {
      action,
      error,
    });

    const message =
      error instanceof Error
        ? error.message
        : "The change could not be saved. Check the server logs.";

    redirect(
      `${path}?tab=${safeTab}&error=${encodeURIComponent(message)}`
    );
  }

  revalidatePath(path);
  revalidatePath(`/dashboard/workspace/${workspaceId}`);

  redirect(`${path}?tab=${safeTab}&saved=1`);
}
