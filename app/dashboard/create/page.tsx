import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import PlanSelection from "@/app/onboarding/plan/PlanSelection";
import WorkspaceSetup from "@/app/onboarding/workspace/WorkspaceSetup";

export default async function CreateWorkspacePage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile, error: profileError } =
    await supabase
      .from("profiles")
      .select("account_plan")
      .eq("id", user.id)
      .maybeSingle();

  if (profileError) {
    throw new Error("Unable to load your account.");
  }

  if (!profile?.account_plan) {
    return (
      <PlanSelection
        profileError={null}
        profileMissing={!profile}
      />
    );
  }

  const { data: onboarding, error } = await supabase
    .from("workspace_onboarding")
    .select("draft, current_step, completed_at")
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) {
    throw new Error("Unable to load workspace setup.");
  }

  return (
    <WorkspaceSetup
      initialDraft={
        onboarding?.completed_at
          ? null
          : onboarding?.draft ?? null
      }
      initialStep={
        onboarding?.completed_at
          ? 1
          : onboarding?.current_step ?? 1
      }
    />
  );
}