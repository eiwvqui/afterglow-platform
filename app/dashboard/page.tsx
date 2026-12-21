
import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import PlanSelection from "@/app/onboarding/plan/PlanSelection";
import WorkspaceSetup from "@/app/onboarding/workspace/WorkspaceSetup";
import {
  Users,
  Network,
  BookOpen,
  CalendarDays,
  Settings,
  ArrowUpRight,
  Sparkles,
} from "lucide-react";

export default async function DashboardPage() {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) redirect("/login");

  const {
    data: initialProfile,
    error: profileError,
  } = await supabase
    .from("profiles")
    .select("account_plan, display_name, avatar_url")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) {
    return (
      <main className="dashboard-entry">
        <section className="dashboard-entry-error">
          <Sparkles size={24} />
          <h1>We couldn&apos;t retrieve your profile.</h1>
          <p>Please try signing in again.</p>
          <small>
            {profileError.code}: {profileError.message}
          </small>
          <Link href="/login">Return to sign in</Link>
        </section>
      </main>
    );
  }

  let profile = initialProfile;

  if (!profile) {
    const metadata = user.user_metadata ?? {};

    const { data: createdProfile, error: createError } = await supabase
      .from("profiles")
      .upsert(
        {
          id: user.id,
          display_name:
            metadata.full_name ||
            metadata.name ||
            metadata.user_name ||
            user.email?.split("@")[0] ||
            "Afterglow user",
          avatar_url: metadata.avatar_url || metadata.picture || null,
        },
        { onConflict: "id" }
      )
      .select("account_plan, display_name, avatar_url")
      .single();

    if (createError || !createdProfile) {
      return (
        <main className="dashboard-entry">
          <section className="dashboard-entry-error">
            <Sparkles size={24} />
            <h1>We couldn&apos;t finish setting up your account.</h1>
            <p>Your login worked, but your profile could not be created.</p>
            <small>
              {createError?.code}: {createError?.message}
            </small>
            <Link href="/login">Return to sign in</Link>
          </section>
        </main>
      );
    }

    profile = createdProfile;
  }

  if (!profile.account_plan) {
    return (
      <main className="dashboard-entry">
        <div className="dashboard-entry-inner">
          <div className="dashboard-entry-brand">
            afterglow<span>.</span>
          </div>

          <div className="dashboard-entry-intro">
            <div className="dashboard-entry-icon">
              <Sparkles size={23} />
            </div>
            <div className="section-kicker">
              A LITTLE SOMETHING TO GET STARTED
            </div>
            <h1>Let&apos;s find your fit.</h1>
            <p>
              Choose the plan that feels right for your organization.
              We&apos;ll help you get everything ready from there.
            </p>
          </div>

          <PlanSelection
            profileError={null}
            profileMissing={false}
          />
        </div>
      </main>
    );
  }

  const { data: progress, error: progressError } = await supabase
    .from("workspace_onboarding")
    .select("draft, current_step, completed_at")
    .eq("user_id", user.id)
    .maybeSingle();

  if (progressError) {
    return (
      <main className="dashboard-entry">
        <section className="dashboard-entry-error">
          <Sparkles size={24} />
          <h1>We couldn&apos;t load your setup.</h1>
          <p>
            Your plan is saved, but we couldn&apos;t retrieve your workspace
            onboarding progress.
          </p>
          <small>{progressError.message}</small>
        </section>
      </main>
    );
  }

  if (!progress?.completed_at) {
    return (
      <WorkspaceSetup
        initialDraft={progress?.draft ?? null}
        initialStep={progress?.current_step ?? 1}
      />
    );
  }

  const { data: workspace, error: workspaceError } = await supabase
    .from("workspaces")
    .select("id, name, slug, plan, brand_color, created_at")
    .eq("owner_id", user.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (workspaceError || !workspace) {
    return (
      <main className="dashboard-entry">
        <section className="dashboard-entry-error">
          <Sparkles size={24} />
          <h1>Your setup needs attention.</h1>
          <p>
            Your onboarding was marked complete, but we couldn&apos;t find
            the workspace associated with your account.
          </p>
          {workspaceError && <small>{workspaceError.message}</small>}
        </section>
      </main>
    );
  }

  return (
    <main className="dashboard-home">
      <aside className="dashboard-home-sidebar">
        <Link href="/" className="dashboard-home-logo">
          afterglow<span>.</span>
        </Link>

        <div className="dashboard-home-workspace">
          <div
            className="dashboard-home-workspace-icon"
            style={{ background: workspace.brand_color }}
          >
            {workspace.name.charAt(0).toUpperCase()}
          </div>
          <div>
            <b>{workspace.name}</b>
            <small>{workspace.plan} plan</small>
          </div>
        </div>

        <div className="dashboard-home-nav-label">WORKSPACE</div>
        <Link href="/dashboard" className="dashboard-home-link active">
          <Users size={17} /> Overview
        </Link>
        <Link href="/dashboard" className="dashboard-home-link">
          <Users size={17} /> Staff directory
        </Link>
        <Link href="/dashboard" className="dashboard-home-link">
          <Network size={17} /> Departments
        </Link>
        <Link href="/dashboard" className="dashboard-home-link">
          <BookOpen size={17} /> Logbooks
        </Link>
        <Link href="/dashboard" className="dashboard-home-link">
          <CalendarDays size={17} /> Inactivity notices
        </Link>

        <div className="dashboard-home-nav-label">CONFIGURATION</div>
        <Link href="/dashboard" className="dashboard-home-link">
          <Settings size={17} /> Workspace settings
        </Link>
      </aside>

      <section className="dashboard-home-content">
        <header className="dashboard-home-top">
          <span>Workspace / Overview</span>
          <div className="dashboard-home-user">
            {profile.avatar_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={profile.avatar_url} alt="" />
            ) : (
              <span>
                {(profile.display_name || "A").charAt(0).toUpperCase()}
              </span>
            )}
            <b>{profile.display_name || "Your account"}</b>
          </div>
        </header>

        <div className="dashboard-home-main">
          <div className="dashboard-home-welcome">
            <div>
              <div className="section-kicker">YOUR WORKSPACE</div>
              <h1>Welcome to {workspace.name}.</h1>
              <p>
                Your workspace is ready. Here&apos;s a little overview.
              </p>
            </div>
            <Link href="/dashboard" className="dashboard-home-settings">
              Settings <ArrowUpRight size={15} />
            </Link>
          </div>

          <div className="dashboard-home-banner">
            <Sparkles size={20} />
            <div>
              <b>You&apos;re all set!</b>
              <p>
                Your workspace has been created. Start organizing your
                staff and building your departments.
              </p>
            </div>
          </div>

          <div className="dashboard-home-cards">
            <article>
              <Users size={20} />
              <span>STAFF DIRECTORY</span>
              <b>Ready to set up</b>
              <small>Add your first staff members.</small>
            </article>
            <article>
              <Network size={20} />
              <span>DEPARTMENTS</span>
              <b>Workspace created</b>
              <small>Your departments are ready.</small>
            </article>
            <article>
              <BookOpen size={20} />
              <span>LOGBOOKS</span>
              <b>Ready to use</b>
              <small>Keep your organization records here.</small>
            </article>
          </div>

          <div className="dashboard-home-panel">
            <div>
              <h2>Workspace details</h2>
              <p>A quick look at your new workspace.</p>
            </div>
            <div className="dashboard-home-detail">
              <span>NAME</span>
              <b>{workspace.name}</b>
            </div>
            <div className="dashboard-home-detail">
              <span>WORKSPACE URL</span>
              <b>afterglowhub.net/{workspace.slug}</b>
            </div>
            <div className="dashboard-home-detail">
              <span>PLAN</span>
              <b>{workspace.plan}</b>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
