
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createBrowserClient } from "@supabase/ssr";
import {
  ArrowLeft,
  Check,
  ChevronRight,
  CircleUserRound,
  CreditCard,
  LogOut,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  UserRound,
} from "lucide-react";
import styles from "./account.module.css";

type Props = {
  email: string | null;
  displayName: string;
  avatarUrl: string | null;
  discordUserId: string | null;
  accountPlan: string | null;
  subscriptionStatus: string;
  billingInterval: string | null;
  createdAt: string;
};

export default function AccountSettings({
  email,
  displayName,
  avatarUrl,
  discordUserId,
  accountPlan,
  subscriptionStatus,
  billingInterval,
  createdAt,
}: Props) {
  const router = useRouter();

  const [name, setName] = useState(displayName);
  const [saving, setSaving] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const planLabel = accountPlan
    ? accountPlan.charAt(0).toUpperCase() + accountPlan.slice(1)
    : "Not selected";

  const statusLabels: Record<string, string> = {
    unselected: "Not selected",
    free: "Free plan",
    pending: "Payment pending",
    active: "Active",
    past_due: "Payment issue",
    canceled: "Canceled",
  };

  const statusLabel =
    statusLabels[subscriptionStatus] || subscriptionStatus;

  const formattedDate = new Intl.DateTimeFormat("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(new Date(createdAt));

  async function saveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setMessage("");
    setError("");

    const cleanedName = name.trim();

    if (cleanedName.length < 2 || cleanedName.length > 40) {
      setError("Your display name must be between 2 and 40 characters.");
      return;
    }

    setSaving(true);

    try {
      const response = await fetch("/api/account/profile", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          displayName: cleanedName,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Unable to update your profile.");
      }

      setName(result.displayName);
      setMessage("Your profile has been updated successfully.");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setSaving(false);
    }
  }

  async function signOut() {
    setSigningOut(true);
    setError("");

    try {
      const supabase = createBrowserClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      );

      const { error: signOutError } = await supabase.auth.signOut();

      if (signOutError) {
        throw signOutError;
      }

      router.replace("/login");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to sign out. Please try again."
      );
      setSigningOut(false);
    }
  }

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <Link href="/" className={styles.logo}>
          afterglow<span>.</span>
        </Link>

        <Link href="/dashboard" className={styles.backLink}>
          <ArrowLeft size={15} />
          Back to workspace
        </Link>
      </header>

      <div className={styles.container}>
        <div className={styles.intro}>
          <div className={styles.kicker}>YOUR AFTERGLOW ACCOUNT</div>
          <h1>Account management.</h1>
          <p>
            Manage your personal information, connected account, and
            subscription preferences.
          </p>
        </div>

        <div className={styles.layout}>
          <aside className={styles.navigation}>
            <div className={styles.navHeading}>ACCOUNT</div>

            <a href="#profile" className={styles.navItem}>
              <UserRound size={17} />
              Profile information
            </a>

            <a href="#subscription" className={styles.navItem}>
              <CreditCard size={17} />
              Subscription
            </a>

            <a href="#connections" className={styles.navItem}>
              <MessageCircle size={17} />
              Connected accounts
            </a>

            <a href="#security" className={styles.navItem}>
              <ShieldCheck size={17} />
              Security
            </a>
          </aside>

          <div className={styles.content}>
            <section id="profile" className={styles.card}>
              <div className={styles.cardHeading}>
                <div className={styles.icon}>
                  <CircleUserRound size={19} />
                </div>
                <div>
                  <h2>Profile information</h2>
                  <p>Manage the information associated with your account.</p>
                </div>
              </div>

              <div className={styles.identity}>
                <div className={styles.avatar}>
                  {avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={avatarUrl} alt="Your profile avatar" />
                  ) : (
                    <span>{displayName.charAt(0).toUpperCase()}</span>
                  )}
                </div>

                <div>
                  <strong>{displayName}</strong>
                  <small>Afterglow account</small>
                </div>
              </div>

              <form onSubmit={saveProfile} className={styles.form}>
                <label htmlFor="displayName">Display name</label>
                <input
                  id="displayName"
                  type="text"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  minLength={2}
                  maxLength={40}
                  required
                />

                <label htmlFor="email">Email address</label>
                <input
                  id="email"
                  type="email"
                  value={email || "No email provided by Discord"}
                  disabled
                />

                <p className={styles.helper}>
                  Your email is provided by Discord and cannot currently
                  be changed through Afterglow.
                </p>

                {message && (
                  <div className={styles.success} role="status">
                    <Check size={16} />
                    {message}
                  </div>
                )}

                {error && (
                  <div className={styles.error} role="alert">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  className={styles.primaryButton}
                  disabled={saving}
                >
                  {saving ? "Saving changes..." : "Save changes"}
                </button>
              </form>
            </section>

            <section id="subscription" className={styles.card}>
              <div className={styles.cardHeading}>
                <div className={styles.icon}>
                  <CreditCard size={19} />
                </div>
                <div>
                  <h2>Subscription and plan</h2>
                  <p>Review your current Afterglow subscription.</p>
                </div>
              </div>

              <div className={styles.planBox}>
                <div>
                  <span className={styles.planEyebrow}>CURRENT PLAN</span>
                  <h3>{planLabel}</h3>
                  <p>
                    {accountPlan === "premium"
                      ? "Your account has Premium access."
                      : accountPlan === "free"
                        ? "You're using the Afterglow Free plan."
                        : "Choose a plan from your dashboard to get started."}
                  </p>
                </div>

                <span className={styles.status}>
                  {statusLabel}
                </span>
              </div>

              <div className={styles.detailRow}>
                <span>Billing interval</span>
                <strong>
                  {billingInterval
                    ? billingInterval === "yearly"
                      ? "Annual"
                      : "Monthly"
                    : "No billing interval"}
                </strong>
              </div>

              <div className={styles.detailRow}>
                <span>Subscription status</span>
                <strong>{statusLabel}</strong>
              </div>

              <div className={styles.premiumBox}>
                <div className={styles.premiumIcon}>
                  <Sparkles size={18} />
                </div>
                <div>
                  <strong>Want more room to grow?</strong>
                  <p>
                    Premium features and secure checkout are being
                    prepared for launch.
                  </p>
                </div>
                <span className={styles.comingSoon}>Coming soon</span>
              </div>
            </section>

            <section id="connections" className={styles.card}>
              <div className={styles.cardHeading}>
                <div className={styles.icon}>
                  <MessageCircle size={19} />
                </div>
                <div>
                  <h2>Connected accounts</h2>
                  <p>External accounts associated with your Afterglow login.</p>
                </div>
              </div>

              <div className={styles.connection}>
                <div className={styles.discordMark}>D</div>
                <div className={styles.connectionInfo}>
                  <strong>Discord</strong>
                  <small>
                    {discordUserId
                      ? `Discord ID: ${discordUserId}`
                      : "Discord account connected"}
                  </small>
                </div>
                <span className={styles.connected}>
                  <Check size={13} /> Connected
                </span>
              </div>

              <p className={styles.helper}>
                Discord is currently your sign-in provider. Additional
                integrations, including Roblox, will be managed separately
                in workspace settings.
              </p>
            </section>

            <section id="security" className={styles.card}>
              <div className={styles.cardHeading}>
                <div className={styles.icon}>
                  <ShieldCheck size={19} />
                </div>
                <div>
                  <h2>Security and account activity</h2>
                  <p>Information about your Afterglow account.</p>
                </div>
              </div>

              <div className={styles.detailRow}>
                <span>Sign-in method</span>
                <strong>Discord OAuth</strong>
              </div>

              <div className={styles.detailRow}>
                <span>Account created</span>
                <strong>{formattedDate}</strong>
              </div>

              <div className={styles.detailRow}>
                <span>Account ID</span>
                <strong className={styles.idText}>Protected</strong>
              </div>

              <div className={styles.securityNote}>
                <ShieldCheck size={17} />
                Your account is authenticated through Discord. Keep
                access to your Discord account secure.
              </div>
            </section>

            <section className={styles.signOutCard}>
              <div>
                <h2>Sign out</h2>
                <p>End your current Afterglow session on this device.</p>
              </div>

              <button
                type="button"
                className={styles.signOutButton}
                onClick={signOut}
                disabled={signingOut}
              >
                <LogOut size={16} />
                {signingOut ? "Signing out..." : "Sign out"}
              </button>
            </section>

            <footer className={styles.footer}>
              <Link href="/dashboard">
                Workspace overview <ChevronRight size={13} />
              </Link>
              <span>afterglowhub.net</span>
            </footer>
          </div>
        </div>
      </div>
    </main>
  );
}
