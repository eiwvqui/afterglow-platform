
"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { createBrowserClient } from "@supabase/ssr";
import {
  ArrowUpRight,
  ChevronDown,
  Plus,
  Search,
  Sun,
  Moon,
  Settings,
  LogOut,
  LayoutGrid,
  Check,
} from "lucide-react";
import styles from "./dashboard.module.css";

type Workspace = {
  id: string;
  name: string;
  slug: string;
  plan: string;
  brandColor: string;
  access: string;
};

type Props = {
  displayName: string;
  avatarUrl: string | null;
  accountPlan: string | null;
  workspaces: Workspace[];
};

export default function DashboardHub({
  displayName,
  avatarUrl,
  accountPlan,
  workspaces,
}: Props) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [theme, setTheme] = useState("light");
  const [search, setSearch] = useState("");
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState("");

  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setTheme(
      document.documentElement.dataset.theme === "dark"
        ? "dark"
        : "light"
    );
  }, []);

  useEffect(() => {
    function handleClick(event: MouseEvent) {
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target as Node)
      ) {
        setMenuOpen(false);
      }
    }

    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") setMenuOpen(false);
    }

    document.addEventListener("mousedown", handleClick);
    document.addEventListener("keydown", handleKey);

    return () => {
      document.removeEventListener("mousedown", handleClick);
      document.removeEventListener("keydown", handleKey);
    };
  }, []);

  function changeTheme(value: string) {
    setTheme(value);
    document.documentElement.dataset.theme = value;

    try {
      localStorage.setItem("afterglow-theme", value);
    } catch {
      // Theme remains active for this page.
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

      const { error: signOutError } =
        await supabase.auth.signOut();

      if (signOutError) throw signOutError;

      window.location.assign("/login");
    } catch {
      setError("Unable to sign out. Please try again.");
      setSigningOut(false);
    }
  }

  const filteredWorkspaces = workspaces.filter((workspace) =>
    workspace.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Link href="/dashboard" className={styles.logo}>
            afterglow<span>.</span>
          </Link>

          <div className={styles.profile} ref={menuRef}>
            <button
              type="button"
              className={styles.profileButton}
              onClick={() => setMenuOpen(!menuOpen)}
              aria-expanded={menuOpen}
              aria-label="Account options"
            >
              <div className={styles.avatar}>
                {avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={avatarUrl} alt="" />
                ) : (
                  displayName.charAt(0).toUpperCase()
                )}
              </div>

              <span className={styles.profileName}>
                {displayName}
              </span>

              <ChevronDown size={14} />
            </button>

            {menuOpen && (
              <div className={styles.dropdown}>
                <div className={styles.dropdownIdentity}>
                  <strong>{displayName}</strong>
                  <small>
                    {accountPlan
                      ? `${accountPlan} account`
                      : "Afterglow account"}
                  </small>
                </div>

                <div className={styles.dropdownSection}>
                  <span className={styles.dropdownLabel}>
                    APPEARANCE
                  </span>

                  <button
                    className={styles.menuItem}
                    onClick={() => changeTheme("light")}
                  >
                    <Sun size={16} />
                    Light mode
                    {theme === "light" && (
                      <Check size={14} className={styles.check} />
                    )}
                  </button>

                  <button
                    className={styles.menuItem}
                    onClick={() => changeTheme("dark")}
                  >
                    <Moon size={16} />
                    Dark mode
                    {theme === "dark" && (
                      <Check size={14} className={styles.check} />
                    )}
                  </button>
                </div>

                <div className={styles.dropdownSection}>
                  <Link
                    href="/account"
                    className={styles.menuItem}
                  >
                    <Settings size={16} />
                    Manage account
                  </Link>

                  <button
                    className={`${styles.menuItem} ${styles.danger}`}
                    onClick={signOut}
                    disabled={signingOut}
                  >
                    <LogOut size={16} />
                    {signingOut ? "Signing out..." : "Sign out"}
                  </button>

                  {error && (
                    <small role="alert">{error}</small>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      <div className={styles.container}>
        <section className={styles.welcome}>
          <div className={styles.kicker}>YOUR AFTERGLOW</div>
          <h1>Welcome back, {displayName}.</h1>
          <p>A little more organized, every day.</p>
        </section>

        <section>
          <div className={styles.sectionHeading}>
            <div>
              <h2>Your workspaces</h2>
              <p>
                {workspaces.length}{" "}
                {workspaces.length === 1
                  ? "workspace"
                  : "workspaces"}{" "}
                available to you.
              </p>
            </div>

            <Link
              href="/dashboard/create"
              className={styles.primaryButton}
            >
              <Plus size={17} />
              New workspace
            </Link>
          </div>

          <div className={styles.search}>
            <Search size={17} />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Find a workspace..."
              aria-label="Search workspaces"
            />
          </div>

          {filteredWorkspaces.length > 0 ? (
            <div className={styles.grid}>
              {filteredWorkspaces.map((workspace) => (
                <Link
                  key={workspace.id}
                  href={`/dashboard/workspace/${workspace.id}`}
                  className={styles.workspaceCard}
                >
                  <div className={styles.cardTop}>
                    <div
                      className={styles.workspaceIcon}
                      style={{
                        backgroundColor: workspace.brandColor,
                      }}
                    >
                      {workspace.name.charAt(0).toUpperCase()}
                    </div>
                    <ArrowUpRight size={19} />
                  </div>

                  <h3>{workspace.name}</h3>
                  <p>{workspace.access}</p>

                  <div className={styles.cardBottom}>
                    <span className={styles.plan}>
                      {workspace.plan} plan
                    </span>
                    <span>Open workspace</span>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className={styles.empty}>
              <LayoutGrid size={29} />
              <h3>
                {search
                  ? "No matching workspaces"
                  : "A fresh start."}
              </h3>
              <p>
                {search
                  ? "Try searching for a different name."
                  : "Create your first workspace and start bringing your team together."}
              </p>

              {!search && (
                <Link
                  href="/dashboard/create"
                  className={styles.primaryButton}
                >
                  <Plus size={16} />
                  Create a workspace
                </Link>
              )}
            </div>
          )}
        </section>

        <footer className={styles.footer}>
          <span>afterglowhub.net</span>
          <span>People management, simplified.</span>
        </footer>
      </div>
    </main>
  );
}
