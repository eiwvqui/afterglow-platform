
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AccountSettings from "./AccountSettings";
import styles from "./account.module.css";

export default async function AccountPage() {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/login");
  }

  const { data: profile, error } = await supabase
    .from("profiles")
    .select(
      "display_name, avatar_url, discord_user_id, account_plan, subscription_status, billing_interval"
    )
    .eq("id", user.id)
    .maybeSingle();

  if (error) {
    return (
      <main className={styles.page}>
        <div className={styles.errorCard}>
          <h1>We couldn&apos;t load your account.</h1>
          <p>{error.message}</p>
          <Link href="/dashboard">Return to dashboard</Link>
        </div>
      </main>
    );
  }

  const metadata = user.user_metadata ?? {};

  return (
    <AccountSettings
      email={user.email ?? null}
      displayName={
        profile?.display_name ||
        metadata.global_name ||
        metadata.full_name ||
        metadata.name ||
        "Afterglow user"
      }
      avatarUrl={profile?.avatar_url || metadata.avatar_url || null}
      discordUserId={profile?.discord_user_id || metadata.provider_id || null}
      accountPlan={profile?.account_plan || null}
      subscriptionStatus={profile?.subscription_status || "unselected"}
      billingInterval={profile?.billing_interval || null}
      createdAt={user.created_at}
    />
  );
}
