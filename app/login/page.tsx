"use client";

import Link from "next/link";
import { useState } from "react";
import { MessageCircle, ShieldCheck, Loader2 } from "lucide-react";
import { createBrowserClient } from "@supabase/ssr";

export default function LoginPage() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function signInWithDiscord() {
    setLoading(true);
    setError("");

    try {
      const supabase = createBrowserClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      );

      const { error } = await supabase.auth.signInWithOAuth({
        provider: "discord",
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
          scopes: "identify email",
        },
      });

      if (error) throw error;
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to sign in. Please try again."
      );
      setLoading(false);
    }
  }

  return (
    <main className="auth-page">
      <Link className="wordmark auth-brand" href="/">
        afterglow<span>.</span>
      </Link>

      <section className="auth-card">
        <div className="auth-mark">
          <ShieldCheck size={23} />
        </div>

        <div className="section-kicker">
          WELCOME TO AFTERGLOW
        </div>

        <h1>
          Make room for
          <br />
          better teamwork.
        </h1>

        <p>
          Sign in with Discord to create or access your workspace.
        </p>

        <button
          type="button"
          className="button primary full"
          onClick={signInWithDiscord}
          disabled={loading}
        >
          {loading ? (
            <Loader2 size={18} className="animate-spin" />
          ) : (
            <MessageCircle size={18} />
          )}

          {loading
            ? "Connecting to Discord..."
            : "Continue with Discord"}
        </button>

        {error && (
          <div
            role="alert"
            className="setup-note"
            style={{ color: "#dc2626" }}
          >
            {error}
          </div>
        )}

        <Link className="backlink" href="/">
          ← Back to home
        </Link>
      </section>

      <small className="auth-foot">
        By continuing, you agree to the platform terms
        and privacy policy.
      </small>
    </main>
  );
}
