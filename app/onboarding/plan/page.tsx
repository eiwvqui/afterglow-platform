
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import PlanSelection from "./PlanSelection";

export default async function PlanOnboardingPage() {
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

  if (!profileError && profile?.account_plan) {
    const { data: progress } = await supabase
      .from("workspace_onboarding")
      .select("completed_at")
      .eq("user_id", user.id)
      .maybeSingle();

    if (progress?.completed_at) {
      redirect("/dashboard");
    }

    redirect("/onboarding/workspace");
  }

  return (
    <main className="plan-onboarding-page">
      <PlanSelection
        profileError={profileError?.message ?? null}
        profileMissing={!profileError && !profile}
      />
    </main>
  );
}
