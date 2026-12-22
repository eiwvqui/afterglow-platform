
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  ArrowLeft,
  Bell,
  BookOpen,
  CalendarClock,
  Clock3,
  Crown,
  LayoutDashboard,
  LockKeyhole,
  Network,
  Plug,
  Settings,
  ShieldCheck,
  Users,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import styles from "./workspace.module.css";

type PageProps = {
  params: Promise<{ id: string }>;
};

const comingSoonItems = [
  { label: "Staff", icon: Users },
  { label: "Departments", icon: Network },
  { label: "Logbooks", icon: BookOpen },
  { label: "Inactivity", icon: CalendarClock },
  { label: "Permissions", icon: ShieldCheck },
  { label: "Integrations", icon: Plug },
  { label: "Settings", icon: Settings },
];

function logSupabaseError(
  operation: string,
  error: {
    message: string;
    code?: string;
    details?: string;
    hint?: string;
  } | null
) {
  if (!error) return;

  console.error(`[Afterglow] ${operation} failed:`, {
    message: error.message,
    code: error.code,
    details: error.details,
    hint: error.hint,
  });
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(value));
}

function formatEntryType(value: string) {
  return value
    .replaceAll("_", " ")
    .replaceAll("-", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export default async function WorkspaceDashboardPage({
  params,
}: PageProps) {
  const { id } = await params;

  let supabase;

  try {
    supabase = await createClient();
  } catch (error) {
    console.error("[Afterglow] Supabase client initialization failed:", error);
    throw new Error("Unable to connect to the workspace database.");
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) {
    logSupabaseError("Authentication", authError);
  }

  if (!user) {
    redirect("/login");
  }

  const { data: workspace, error: workspaceError } =
    await supabase
      .from("workspaces")
      .select(
        "id, name, slug, plan, brand_color, description, timezone, owner_id"
      )
      .eq("id", id)
      .maybeSingle();

  if (workspaceError) {
    logSupabaseError("Workspace lookup", workspaceError);
    throw new Error("Unable to load this workspace.");
  }

  if (!workspace) {
    notFound();
  }

  const isOwner = workspace.owner_id === user.id;

  const { data: membership, error: membershipError } =
    await supabase
      .from("workspace_members")
      .select("id, status, title")
      .eq("workspace_id", id)
      .eq("user_id", user.id)
      .maybeSingle();

  if (membershipError) {
    logSupabaseError("Workspace membership lookup", membershipError);
    throw new Error("Unable to verify workspace access.");
  }

  if (!isOwner && (!membership || membership.status !== "active")) {
    redirect("/dashboard");
  }

  const [
    staffResult,
    departmentResult,
    logbookResult,
    pendingResult,
    recentResult,
    profileResult,
  ] = await Promise.all([
    supabase
      .from("workspace_members")
      .select("id", { count: "exact", head: true })
      .eq("workspace_id", id)
      .eq("status", "active"),

    supabase
      .from("departments")
      .select("id", { count: "exact", head: true })
      .eq("workspace_id", id),

    supabase
      .from("logbook_entries")
      .select("id", { count: "exact", head: true })
      .eq("workspace_id", id),

    supabase
      .from("inactivity_notices")
      .select("id", { count: "exact", head: true })
      .eq("workspace_id", id)
      .eq("status", "pending"),

    supabase
      .from("logbook_entries")
      .select("id, title, entry_type, created_at")
      .eq("workspace_id", id)
      .order("created_at", { ascending: false })
      .limit(5),

    supabase
      .from("profiles")
      .select("display_name, avatar_url")
      .eq("id", user.id)
      .maybeSingle(),
  ]);

  const queryErrors = {
    staff: staffResult.error,
    departments: departmentResult.error,
    logbooks: logbookResult.error,
    inactivity: pendingResult.error,
    recentActivity: recentResult.error,
    profile: profileResult.error,
  };

  const hasQueryError = Object.values(queryErrors).some(Boolean);

  if (hasQueryError) {
    console.error("[Afterglow] Workspace overview queries failed:", {
      workspaceId: id,
      userId: user.id,
      errors: Object.fromEntries(
        Object.entries(queryErrors).map(([name, error]) => [
          name,
          error
            ? {
                message: error.message,
                code: error.code,
                details: error.details,
                hint: error.hint,
              }
            : null,
        ])
      ),
    });

    throw new Error("Unable to load workspace overview information.");
  }

  const displayName =
    profileResult.data?.display_name ||
    user.user_metadata?.full_name ||
    user.user_metadata?.name ||
    "Team member";

  const stats = [
    {
      label: "Active staff",
      value: staffResult.count ?? 0,
      description: "People in this workspace",
      icon: Users,
    },
    {
      label: "Departments",
      value: departmentResult.count ?? 0,
      description: "Your team structure",
      icon: Network,
    },
    {
      label: "Pending notices",
      value: pendingResult.count ?? 0,
      description: "Awaiting review",
      icon: CalendarClock,
    },
    {
      label: "Logbook entries",
      value: logbookResult.count ?? 0,
      description: "Recorded team activity",
      icon: BookOpen,
    },
  ];

  return (
    <main className={styles.shell}>
      <aside className={styles.sidebar}>
        <Link href="/dashboard" className={styles.brand}>
          afterglow<span>.</span>
        </Link>

        <Link href="/dashboard" className={styles.backLink}>
          <ArrowLeft size={15} />
          All workspaces
        </Link>

        <div className={styles.workspaceCard}>
          <div
            className={styles.workspaceIcon}
            style={{ backgroundColor: workspace.brand_color }}
          >
            {workspace.name.charAt(0).toUpperCase()}
          </div>

          <div className={styles.workspaceIdentity}>
            <strong>{workspace.name}</strong>
            <span>{workspace.plan} plan</span>
          </div>
        </div>

        <div className={styles.navLabel}>WORKSPACE</div>

        <Link
          href={`/dashboard/workspace/${id}`}
          className={`${styles.navItem} ${styles.active}`}
        >
          <LayoutDashboard size={17} />
          Overview
        </Link>

        <div className={styles.navLabel}>MANAGEMENT</div>

        <div className={styles.navList}>
          {comingSoonItems.map((item) => {
            const Icon = item.icon;

            return (
              <div
                className={styles.disabledNavItem}
                key={item.label}
                title={`${item.label} management is coming next`}
              >
                <Icon size={17} />
                <span>{item.label}</span>
                <small>Soon</small>
              </div>
            );
          })}
        </div>

        <div className={styles.sidebarBottom}>
          <div className={styles.sidebarNote}>
            <Crown size={16} />
            <div>
              <strong>
                {workspace.plan === "premium"
                  ? "Premium workspace"
                  : "Free workspace"}
              </strong>
              <span>Workspace plan</span>
            </div>
          </div>

          <Link href="/account" className={styles.accountLink}>
            <Settings size={16} />
            Account settings
          </Link>
        </div>
      </aside>

      <section className={styles.main}>
        <header className={styles.topbar}>
          <div className={styles.breadcrumb}>
            <Link href="/dashboard">Workspaces</Link>
            <span>/</span>
            <strong>{workspace.name}</strong>
          </div>

          <div className={styles.userArea}>
            <span className={styles.userName}>{displayName}</span>
            <div className={styles.userAvatar}>
              {displayName.charAt(0).toUpperCase()}
            </div>
          </div>
        </header>

        <div className={styles.content}>
          <section className={styles.welcome}>
            <div>
              <div className={styles.eyebrow}>WORKSPACE OVERVIEW</div>
              <h1>Welcome to {workspace.name}.</h1>
              <p>
                Your team&apos;s activity and workspace information, all in one
                place.
              </p>
            </div>

            <div className={styles.accessBadge}>
              <ShieldCheck size={15} />
              {isOwner ? "Workspace owner" : "Workspace member"}
            </div>
          </section>

          {workspace.description && (
            <div className={styles.description}>
              {workspace.description}
            </div>
          )}

          <section className={styles.statsGrid}>
            {stats.map((stat) => {
              const Icon = stat.icon;

              return (
                <article className={styles.statCard} key={stat.label}>
                  <div className={styles.statTop}>
                    <span>{stat.label}</span>
                    <div className={styles.statIcon}>
                      <Icon size={17} />
                    </div>
                  </div>

                  <strong>{stat.value}</strong>
                  <small>{stat.description}</small>
                </article>
              );
            })}
          </section>

          <section className={styles.lowerGrid}>
            <article className={styles.panel}>
              <div className={styles.panelHeader}>
                <div>
                  <h2>Recent activity</h2>
                  <p>The latest entries recorded in your workspace.</p>
                </div>
                <BookOpen size={18} />
              </div>

              {recentResult.data && recentResult.data.length > 0 ? (
                <div className={styles.activityList}>
                  {recentResult.data.map((entry) => (
                    <div className={styles.activityItem} key={entry.id}>
                      <div className={styles.activityDot} />

                      <div className={styles.activityInfo}>
                        <strong>{entry.title}</strong>
                        <span>
                          {formatEntryType(entry.entry_type)}
                        </span>
                      </div>

                      <time dateTime={entry.created_at}>
                        {formatDate(entry.created_at)}
                      </time>
                    </div>
                  ))}
                </div>
              ) : (
                <div className={styles.emptyActivity}>
                  <div className={styles.emptyIcon}>
                    <Clock3 size={20} />
                  </div>
                  <strong>No activity just yet</strong>
                  <p>
                    Once your team starts recording entries, they will appear
                    here.
                  </p>
                </div>
              )}
            </article>

            <article className={styles.panel}>
              <div className={styles.panelHeader}>
                <div>
                  <h2>Workspace details</h2>
                  <p>A quick look at your workspace configuration.</p>
                </div>
                <LockKeyhole size={18} />
              </div>

              <div className={styles.detailList}>
                <div>
                  <span>Workspace name</span>
                  <strong>{workspace.name}</strong>
                </div>

                <div>
                  <span>Workspace address</span>
                  <strong>{workspace.slug}</strong>
                </div>

                <div>
                  <span>Plan</span>
                  <strong className={styles.capitalize}>
                    {workspace.plan}
                  </strong>
                </div>

                <div>
                  <span>Timezone</span>
                  <strong>{workspace.timezone || "UTC"}</strong>
                </div>

                <div>
                  <span>Your access</span>
                  <strong>
                    {isOwner ? "Owner" : membership?.title || "Staff member"}
                  </strong>
                </div>
              </div>

              <div className={styles.detailsNote}>
                <Bell size={15} />
                Workspace settings and management tools will be available
                here as they are added.
              </div>
            </article>
          </section>

          <footer className={styles.footer}>
            <span>
              afterglow<span className={styles.footerDot}>.</span>
            </span>
            <span>People management, simplified.</span>
          </footer>
        </div>
      </section>
    </main>
  );
}
