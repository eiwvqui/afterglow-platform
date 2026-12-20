
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import WorkspaceSetup from "./WorkspaceSetup";

export default async function WorkspaceOnboardingPage() {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/login");
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("account_plan")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError || !profile) {
    redirect("/onboarding/plan");
  }

  if (!profile.account_plan) {
    redirect("/onboarding/plan");
  }

  const { data: progress, error: progressError } = await supabase
    .from("workspace_onboarding")
    .select("draft, current_step, completed_at")
    .eq("user_id", user.id)
    .maybeSingle();

  if (progressError) {
    return (
      <main className="onboarding-page">
        <div className="onboarding-shell">
          <div className="onboarding-card">
            <h1>We couldn&apos;t load your setup.</h1>
            <p>
              Please refresh the page. If the problem continues, check
              your Supabase permissions for workspace_onboarding.
            </p>
          </div>
        </div>
      </main>
    );
  }

  if (progress?.completed_at) {
    redirect("/dashboard");
  }

  return (
    <WorkspaceSetup
      initialDraft={progress?.draft ?? null}
      initialStep={progress?.current_step ?? 1}
    />
  );
}
