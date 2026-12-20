import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import PlanSelection from "./PlanSelection";

export default async function PlanOnboardingPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("account_plan")
    .eq("id", user.id)
    .maybeSingle();

  if (!error && profile?.account_plan) redirect("/dashboard");

  return (
    <main className="plan-onboarding-page">
      <PlanSelection migrationMissing={Boolean(error)} />
    </main>
  );
}
