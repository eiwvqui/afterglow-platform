
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Check, Loader2, Sparkles, ShieldCheck } from "lucide-react";

type Props = {
  profileError: string | null;
  profileMissing: boolean;
};

const freeFeatures = [
  "1 workspace",
  "Up to 300 staff members",
  "Staff directory and departments",
  "Basic logbooks",
  "Inactivity notices",
  "Up to 2 Discord and 2 Roblox integrations",
  "Department-based permissions",
];

const premiumFeatures = [
  "Unlimited workspaces and staff",
  "Custom workspace branding",
  "Advanced role and action permissions",
  "Applications and activity tracking",
  "Unlimited Discord and Roblox integrations",
  "Custom workspace subdomain",
];

export default function PlanSelection({
  profileError,
  profileMissing,
}: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function chooseFree() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/account/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: "free" }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Unable to save your plan.");
      }

      router.replace("/dashboard");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
      setLoading(false);
    }
  }

  return (
    <div className="plan-onboarding-wrap">
      <Link className="wordmark plan-brand" href="/">
        afterglow<span>.</span>
      </Link>

      <div className="plan-heading">
        <div className="section-kicker">YOUR AFTERGLOW ACCOUNT</div>
        <div className="plan-welcome-icon">
          <Sparkles size={21} />
        </div>
        <h1>Choose how you&apos;d like to get started.</h1>
        <p>
          Your plan sets the tools and workspace limits available to your
          organization. You can upgrade later.
        </p>
      </div>

      {profileError && (
        <div className="plan-error" role="alert">
          <b>We couldn&apos;t load your account profile.</b>
          <p>
            The plan-selection options are still available. Here is the
            database response to help us diagnose the issue:
          </p>
          <code>{profileError}</code>
        </div>
      )}

      {profileMissing && (
        <div className="plan-error" role="alert">
          <b>Your account profile could not be found.</b>
          <p>
            Your account is signed in, but Afterglow could not find its
            corresponding profile record.
          </p>
        </div>
      )}

      <div className="plan-choice-grid">
        <section className="plan-choice-card">
          <div className="plan-choice-top">
            <span className="plan-eyebrow">GET STARTED</span>
            <span className="plan-pill">Free forever</span>
          </div>

          <h2>Free</h2>
          <div className="plan-price">
            $0 <small>/ forever</small>
          </div>

          <p className="plan-card-description">
            The essentials to organize and manage your team.
          </p>

          <ul>
            {freeFeatures.map((feature) => (
              <li key={feature}>
                <Check size={16} />
                {feature}
              </li>
            ))}
          </ul>

          <button
            className="button primary full plan-select-button"
            onClick={chooseFree}
            disabled={loading}
          >
            {loading ? (
              <>
                <Loader2 size={17} className="animate-spin" />
                Saving your choice...
              </>
            ) : (
              "Continue with Free"
            )}
          </button>
        </section>

        <section className="plan-choice-card premium-choice">
          <div className="plan-choice-top">
            <span className="plan-eyebrow">
              FOR GROWING ORGANIZATIONS
            </span>
            <span className="plan-pill premium-pill">
              <Sparkles size={12} /> Premium
            </span>
          </div>

          <h2>Premium</h2>
          <div className="plan-price">
            Choose billing <small>monthly or yearly</small>
          </div>

          <p className="plan-card-description">
            More flexibility, control, and room to grow.
          </p>

          <ul>
            {premiumFeatures.map((feature) => (
              <li key={feature}>
                <Check size={16} />
                {feature}
              </li>
            ))}
          </ul>

          <div className="premium-billing-options">
            <div>
              <b>Monthly</b>
              <span>Pay month to month</span>
            </div>
            <div>
              <b>Yearly</b>
              <span>One annual payment</span>
            </div>
          </div>

          <button
            className="button secondary full plan-select-button"
            disabled
            title="Premium checkout will be available after billing is configured"
          >
            Premium checkout coming soon
          </button>
        </section>
      </div>

      {error && (
        <div className="plan-error" role="alert">
          {error}
        </div>
      )}

      <div className="plan-security-note">
        <ShieldCheck size={15} />
        Your plan is saved securely to your Afterglow account.
      </div>

      <p className="plan-footer">
        You can review your plan and upgrade from account settings at any time.
      </p>
    </div>
  );
}
