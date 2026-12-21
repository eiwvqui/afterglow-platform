
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import DashboardHub from "./DashboardHub";

export default async function DashboardPage() {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) redirect("/login");

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("display_name, avatar_url, account_plan")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) {
    throw new Error("Unable to load your Afterglow profile.");
  }

  const { data: workspaces, error: workspaceError } = await supabase
    .from("workspaces")
    .select("id, name, slug, plan, brand_color, owner_id")
    .order("created_at", { ascending: false });

  if (workspaceError) {
    throw new Error("Unable to load your workspaces.");
  }

  const metadata = user.user_metadata ?? {};

  return (
    <DashboardHub
      displayName={
        profile?.display_name ||
        metadata.full_name ||
        metadata.name ||
        "Afterglow user"
      }
      avatarUrl={
        profile?.avatar_url ||
        metadata.avatar_url ||
        null
      }
      accountPlan={profile?.account_plan ?? null}
      workspaces={(workspaces ?? []).map((workspace) => ({
        id: workspace.id,
        name: workspace.name,
        slug: workspace.slug,
        plan: workspace.plan,
        brandColor: workspace.brand_color,
        access:
          workspace.owner_id === user.id
            ? "Owner"
            : "Staff member",
      }))}
    />
  );
}
