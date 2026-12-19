
import Link from "next/link";
import {
  ArrowUpRight,
  Check,
  Users,
  ClipboardList,
  Network,
  ShieldCheck,
} from "lucide-react";

const features = [
  {
    icon: Users,
    title: "A clear staff directory",
    text: "Keep member profiles, roles, departments and staff history organized.",
  },
  {
    icon: ClipboardList,
    title: "Useful logbooks",
    text: "Record important staff actions with consistent, searchable records.",
  },
  {
    icon: Network,
    title: "Departments that make sense",
    text: "Organize your team into departments and keep access appropriately scoped.",
  },
  {
    icon: ShieldCheck,
    title: "Permissions that scale",
    text: "Start with department access and unlock granular role permissions on Premium.",
  },
];

export default function Home() {
  return (
    <main>
      <nav className="topnav">
        <Link className="wordmark" href="/">
          afterglow<span>.</span>
        </Link>
        <div className="navlinks">
          <a href="#features">Features</a>
          <a href="#pricing">Pricing</a>
          <Link className="navlogin" href="/login">
            Sign in <ArrowUpRight size={15} />
          </Link>
        </div>
      </nav>

      <section className="hero wrap">
        <div className="eyebrow">
          <span className="eyedot" /> PEOPLE MANAGEMENT, SIMPLIFIED
        </div>

        <h1>
          Your team deserves
          <br />
          <span>better organization.</span>
        </h1>

        <p className="hero-copy">
          A calmer, clearer way to manage staff, departments and day-to-day
          operations across your online community.
        </p>

        <div className="hero-actions">
          <Link className="button primary" href="/login">
            Get started <ArrowUpRight size={17} />
          </Link>
          <a className="button secondary" href="#features">
            Explore features
          </a>
        </div>

        <div className="preview">
          <div className="previewbar">
            <div className="dots">
              <i />
              <i />
              <i />
            </div>
            <span>workspace.afterglowhub.net/dashboard</span>
            <span className="preview-status">Workspace preview</span>
          </div>

          <div className="previewbody">
            <aside className="preview-side">
              <b>
                afterglow<span>.</span>
              </b>
              <small>WORKSPACE</small>
              <strong>▦ &nbsp; Overview</strong>
              <label>♙ &nbsp; Staff directory</label>
              <label>▤ &nbsp; Logbooks</label>
              <label>⌘ &nbsp; Departments</label>
              <small>MANAGEMENT</small>
              <label>◷ &nbsp; Inactivity</label>
              <label>⚙ &nbsp; Settings</label>
            </aside>

            <div className="preview-main">
              <div className="preview-heading">
                <div>
                  <small>MONDAY, YOUR WORKSPACE</small>
                  <h3>Good morning.</h3>
                </div>
                <div className="avatar">A</div>
              </div>

              <div className="statgrid">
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
                  <em>Needs review</em>
                </div>
              </div>

              <div className="preview-lower">
                <div className="panel">
                  <b>Department overview</b>

                  <p>
                    <span>Staffing</span>
                    <strong>42 members</strong>
                  </p>
                  <div className="bar">
                    <i style={{ width: "72%" }} />
                  </div>

                  <p>
                    <span>Relations</span>
                    <strong>31 members</strong>
                  </p>
                  <div className="bar">
                    <i style={{ width: "54%" }} />
                  </div>

                  <p>
                    <span>Moderation</span>
                    <strong>28 members</strong>
                  </p>
                  <div className="bar">
                    <i style={{ width: "48%" }} />
                  </div>
                </div>

                <div className="panel">
                  <b>Recent activity</b>
                  <p>
                    <span>New staff member added</span>
                    <small>12 min ago</small>
                  </p>
                  <p>
                    <span>Department updated</span>
                    <small>1 hr ago</small>
                  </p>
                  <p>
                    <span>Inactivity notice submitted</span>
                    <small>3 hrs ago</small>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="features" className="section wrap">
        <div className="section-kicker">BUILT FOR YOUR WORKFLOW</div>
        <h2>
          Everything in its
          <br />
          right place.
        </h2>

        <div className="featuregrid">
          {features.map(({ icon: Icon, title, text }) => (
            <article className="feature" key={title}>
              <div className="feature-icon">
                <Icon size={20} />
              </div>
              <h3>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="pricing" className="pricing-section">
        <div className="wrap">
          <div className="section-kicker">
            SIMPLE, TRANSPARENT PRICING
          </div>

          <h2>
            Start free. Grow when
            <br />
            you&apos;re ready.
          </h2>

          <div className="plans">
            <article className="plan">
              <span className="plan-label">FOR STARTING TEAMS</span>
              <h3>Free</h3>
              <div className="price">
                $0 <small>/ forever</small>
              </div>

              <ul>
                {[
                  "1 workspace",
                  "Up to 300 staff members",
                  "Basic logbooks and staff directory",
                  "Inactivity notices and departments",
                  "Up to 2 Roblox integrations",
                  "Up to 2 Discord integrations",
                  "Department-based permissions",
                ].map((x) => (
                  <li key={x}>
                    <Check size={16} />
                    {x}
                  </li>
                ))}
              </ul>

              <Link className="button secondary full" href="/login">
                Get started
              </Link>
            </article>

            <article className="plan premium">
              <span className="plan-label">
                FOR GROWING ORGANIZATIONS
              </span>
              <h3>Premium</h3>
              <div className="price">Coming soon</div>

              <ul>
                {[
                  "Unlimited workspaces and staff",
                  "Custom workspace branding and subdomain",
                  "Advanced role-specific permissions",
                  "Application management",
                  "Activity tracking",
                  "Unlimited Roblox integrations",
                  "Unlimited Discord integrations",
                ].map((x) => (
                  <li key={x}>
                    <Check size={16} />
                    {x}
                  </li>
                ))}
              </ul>

              <Link className="button primary full" href="/login">
                Join the early access list
              </Link>
            </article>
          </div>
        </div>
      </section>

      <footer className="footer wrap">
        <Link className="wordmark" href="/">
          afterglow<span>.</span>
        </Link>
        <span>Thoughtful tools for better teams.</span>
        <small>
          © {new Date().getFullYear()} Afterglow
        </small>
      </footer>
    </main>
  );
}
