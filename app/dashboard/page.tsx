
import Link from "next/link";
import {
  Users,
  BookOpen,
  Network,
  CalendarClock,
  Settings,
  LayoutDashboard,
  Plug,
  ShieldCheck,
  Bell,
  Search,
  ChevronDown,
  Crown,
} from "lucide-react";

const nav = [
  {
    label: "WORKSPACE",
    items: [
      ["Overview", LayoutDashboard],
      ["Staff directory", Users],
      ["Departments", Network],
      ["Logbooks", BookOpen],
      ["Inactivity notices", CalendarClock],
    ],
  },
  {
    label: "CONFIGURATION",
    items: [
      ["Integrations", Plug],
      ["Permissions", ShieldCheck],
      ["Workspace settings", Settings],
    ],
  },
] as const;

const departments: [string, number, number][] = [
  ["Staffing", 42, 72],
  ["Relations", 31, 54],
  ["Moderation", 28, 48],
  ["Human Resources", 27, 45],
];

const activities: [string, string, string][] = [
  ["New staff member added", "Staffing", "12 min ago"],
  ["Department updated", "Relations", "1 hr ago"],
  ["Inactivity notice submitted", "Moderation", "3 hrs ago"],
  ["Staff record updated", "Human Resources", "Yesterday"],
];

export default function DashboardPage() {
  return (
    <main className="dashboard-shell">
      <aside className="sidebar">
        <Link className="wordmark" href="/">
          afterglow<span>.</span>
        </Link>

        <button className="workspace-switch">
          <span className="workspace-icon">S</span>
          <span>
            <b>Sample workspace</b>
            <small>Free plan</small>
          </span>
          <ChevronDown size={15} />
        </button>

        {nav.map((group) => (
          <div className="navgroup" key={group.label}>
            <small>{group.label}</small>
            {group.items.map(([label, Icon], i) => (
              <Link
                key={label}
                className={
                  i === 0 && group.label === "WORKSPACE"
                    ? "side-link active"
                    : "side-link"
                }
                href="/dashboard"
              >
                <Icon size={17} />
                {label}
              </Link>
            ))}
          </div>
        ))}

        <div className="sidebar-bottom">
          <div className="upgrade">
            <Crown size={17} />
            <b>Make more room.</b>
            <p>Unlock advanced tools for your team.</p>
            <span>Explore Premium ↗</span>
          </div>

          <div className="profile">
            <div className="avatar">G</div>
            <span>
              <b>Guest preview</b>
              <small>Not connected</small>
            </span>
            <Settings size={16} />
          </div>
        </div>
      </aside>

      <section className="dash-content">
        <header className="dash-top">
          <div className="crumb">
            Workspace <span>/</span> Overview
          </div>
          <div className="top-actions">
            <button className="icon-button">
              <Search size={18} />
            </button>
            <button className="icon-button">
              <Bell size={18} />
            </button>
            <div className="avatar">G</div>
          </div>
        </header>

        <div className="dash-inner">
          <div className="dash-welcome">
            <div>
              <div className="section-kicker">
                MONDAY, YOUR WORKSPACE
              </div>
              <h1>Good morning.</h1>
              <p>
                Here&apos;s what&apos;s happening across your team.
              </p>
            </div>
            <button className="button secondary">
              Workspace settings <Settings size={16} />
            </button>
          </div>

          <div className="notice">
            <span>i</span>
            <p>
              <b>Preview mode</b> — this dashboard currently displays sample
              data. Connect Supabase and enable Discord OAuth to use real
              workspace data.
            </p>
          </div>

          <div className="statgrid dash-stats">
            <div className="stat">
              <small>TOTAL STAFF</small>
              <b>128</b>
              <em>Across 4 departments</em>
            </div>
            <div className="stat">
              <small>DEPARTMENTS</small>
              <b>04</b>
              <em>All departments active</em>
            </div>
            <div className="stat">
              <small>OPEN NOTICES</small>
              <b>06</b>
              <em>Review when you can</em>
            </div>
            <div className="stat">
              <small>RECENT LOGS</small>
              <b>24</b>
              <em>This month</em>
            </div>
          </div>

          <div className="dash-panels">
            <article className="panel">
              <div className="panel-head">
                <div>
                  <h3>Department overview</h3>
                  <p>Staff distribution across your organization.</p>
                </div>
                <button className="text-button">
                  View departments →
                </button>
              </div>

              {departments.map(([name, count, width]) => (
                <div className="dept-row" key={name}>
                  <div>
                    <b>{name}</b>
                    <span>{count} members</span>
                  </div>
                  <div className="bar">
                    <i style={{ width: `${width}%` }} />
                  </div>
                </div>
              ))}
            </article>

            <article className="panel">
              <div className="panel-head">
                <div>
                  <h3>Recent activity</h3>
                  <p>Latest changes in your workspace.</p>
                </div>
              </div>

              {activities.map(([title, dept, time]) => (
                <div className="activity-row" key={title}>
                  <div className="activity-dot" />
                  <div>
                    <b>{title}</b>
                    <small>
                      {dept} · {time}
                    </small>
                  </div>
                </div>
              ))}
            </article>
          </div>

          <div className="bottom-grid">
            <article className="panel">
              <h3>Quick access</h3>
              <div className="quicklinks">
                <Link href="/dashboard">
                  <Users size={17} /> Staff directory <span>→</span>
                </Link>
                <Link href="/dashboard">
                  <BookOpen size={17} /> Logbooks <span>→</span>
                </Link>
                <Link href="/dashboard">
                  <CalendarClock size={17} /> Inactivity notices{" "}
                  <span>→</span>
                </Link>
              </div>
            </article>

            <article className="panel integration-card">
              <Plug size={20} />
              <h3>Connect your tools</h3>
              <p>
                Roblox and Discord integrations are optional. Add them
                whenever you&apos;re ready.
              </p>
              <Link href="/dashboard">Manage integrations →</Link>
            </article>
          </div>
        </div>
      </section>
    </main>
  );
}
