
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Circle,
  Loader2,
  ShieldCheck,
  Users,
  Network,
  BookOpen,
  Plug,
  Settings2,
  LayoutDashboard,
} from "lucide-react";

type Department = {
  name: string;
  description: string;
};

type WorkspaceDraft = {
  workspaceName: string;
  workspaceSlug: string;
  description: string;
  timezone: string;
  departments: Department[];
  permissions: {
    ownerFullAccess: boolean;
    departmentLeadsManageMembers: boolean;
    membersViewDirectory: boolean;
    membersSubmitNotices: boolean;
  };
  integrations: {
    discord: boolean;
    roblox: boolean;
  };
  preferences: {
    brandColor: string;
    inactivityReminders: boolean;
    activityNotifications: boolean;
    weeklySummary: boolean;
  };
};

const defaultDraft: WorkspaceDraft = {
  workspaceName: "",
  workspaceSlug: "",
  description: "",
  timezone: "UTC",
  departments: [
    {
      name: "Staffing",
      description: "Staff coordination and team operations.",
    },
    {
      name: "Relations",
      description: "Community relations and partnerships.",
    },
    {
      name: "Moderation",
      description: "Moderation and community safety.",
    },
    {
      name: "Human Resources",
      description: "Staff records and internal administration.",
    },
  ],
  permissions: {
    ownerFullAccess: true,
    departmentLeadsManageMembers: true,
    membersViewDirectory: true,
    membersSubmitNotices: true,
  },
  integrations: {
    discord: false,
    roblox: false,
  },
  preferences: {
    brandColor: "#bd7599",
    inactivityReminders: true,
    activityNotifications: true,
    weeklySummary: false,
  },
};

const steps = [
  "Workspace details",
  "Getting to know Afterglow",
  "Staff structure",
  "Permissions",
  "Integrations",
  "Preferences",
  "Review and launch",
];

const features = [
  {
    icon: Users,
    title: "Staff directory",
    description:
      "Keep staff profiles, titles, membership status, and team information organized in one place.",
  },
  {
    icon: Network,
    title: "Departments",
    description:
      "Separate your organization into departments and assign staff to the teams they belong to.",
  },
  {
    icon: BookOpen,
    title: "Logbooks",
    description:
      "Keep a record of staff updates, internal notes, and important organizational events.",
  },
  {
    icon: ShieldCheck,
    title: "Permissions",
    description:
      "Control who can manage your workspace and which actions different staff members can perform.",
  },
];

function makeSlug(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
}

export default function WorkspaceSetup({
  initialDraft,
  initialStep,
}: {
  initialDraft: Partial<WorkspaceDraft> | null;
  initialStep: number;
}) {
  const router = useRouter();

  const [draft, setDraft] = useState<WorkspaceDraft>(() => ({
    ...defaultDraft,
    ...(initialDraft ?? {}),
    permissions: {
      ...defaultDraft.permissions,
      ...(initialDraft?.permissions ?? {}),
    },
    integrations: {
      ...defaultDraft.integrations,
      ...(initialDraft?.integrations ?? {}),
    },
    preferences: {
      ...defaultDraft.preferences,
      ...(initialDraft?.preferences ?? {}),
    },
    departments:
      initialDraft?.departments ?? defaultDraft.departments,
  }));

  const [step, setStep] = useState(
    Math.min(7, Math.max(1, initialStep || 1))
  );
  const [slugEdited, setSlugEdited] = useState(
    Boolean(initialDraft?.workspaceSlug)
  );
  const [saving, setSaving] = useState(false);
  const [launching, setLaunching] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(async () => {
      try {
        setSaving(true);

        const response = await fetch("/api/workspace/onboarding", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            draft,
            currentStep: step,
          }),
        });

        if (!response.ok) {
          const result = await response.json();
          throw new Error(result.error || "Unable to save progress.");
        }

        setSaveMessage("All changes saved");
      } catch {
        setSaveMessage("Changes will retry when you continue");
      } finally {
        setSaving(false);
      }
    }, 700);

    return () => window.clearTimeout(timer);
  }, [draft, step]);

  function updateDraft<K extends keyof WorkspaceDraft>(
    key: K,
    value: WorkspaceDraft[K]
  ) {
    setDraft((current) => ({
      ...current,
      [key]: value,
    }));
  }

  async function saveProgress(nextStep: number) {
    const response = await fetch("/api/workspace/onboarding", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        draft,
        currentStep: nextStep,
      }),
    });

    if (!response.ok) {
      const result = await response.json();
      throw new Error(result.error || "Unable to save your progress.");
    }
  }

  async function nextStep() {
    setError("");

    if (step === 1) {
      if (draft.workspaceName.trim().length < 2) {
        setError("Please enter a workspace name with at least 2 characters.");
        return;
      }

      if (makeSlug(draft.workspaceSlug).length < 3) {
        setError("Your workspace URL must contain at least 3 characters.");
        return;
      }
    }

    try {
      setSaving(true);
      await saveProgress(Math.min(7, step + 1));
      setStep((current) => Math.min(7, current + 1));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to save your progress."
      );
    } finally {
      setSaving(false);
    }
  }

  async function previousStep() {
    setError("");

    try {
      setSaving(true);
      await saveProgress(Math.max(1, step - 1));
      setStep((current) => Math.max(1, current - 1));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to save your progress."
      );
    } finally {
      setSaving(false);
    }
  }

  async function launchWorkspace() {
    setError("");

    if (draft.workspaceName.trim().length < 2) {
      setError("Please enter a valid workspace name.");
      setStep(1);
      return;
    }

    setLaunching(true);

    try {
      const response = await fetch("/api/workspace/onboarding/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ draft }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Unable to create your workspace.");
      }

      router.replace("/dashboard");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
      setLaunching(false);
    }
  }

  const progress = (step / 7) * 100;

  return (
    <main className="onboarding-page">
      <div className="onboarding-shell">
        <header className="onboarding-header">
          <Link className="wordmark" href="/">
            afterglow<span>.</span>
          </Link>

          <div className="onboarding-save-status">
            {saving ? (
              <>
                <Loader2 size={13} className="animate-spin" />
                Saving
              </>
            ) : (
              <>
                <CheckCircle2 size={13} />
                {saveMessage || "Your setup"}
              </>
            )}
          </div>
        </header>

        <div className="onboarding-intro">
          <div className="section-kicker">WORKSPACE SETUP</div>
          <h1>Let's get your workspace ready.</h1>
          <p>
            A few quick steps will help us configure Afterglow around
            the way your organization works.
          </p>
        </div>

        <div className="onboarding-step-meta">
          <span>STEP {step} OF 7</span>
          <span>{steps[step - 1]}</span>
        </div>

        <div
          className="onboarding-progress"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
        >
          <span style={{ width: `${progress}%` }} />
        </div>

        <div className="onboarding-layout">
          <aside className="onboarding-step-list">
            {steps.map((label, index) => {
              const number = index + 1;
              const active = number === step;
              const completed = number < step;

              return (
                <div
                  className={`onboarding-step-item ${
                    active ? "active" : ""
                  } ${completed ? "completed" : ""}`}
                  key={label}
                >
                  <span className="onboarding-step-number">
                    {completed ? <Check size={13} /> : number}
                  </span>
                  <span>{label}</span>
                </div>
              );
            })}
          </aside>

          <section className="onboarding-card">
            {step === 1 && (
              <>
                <div className="onboarding-step-label">01 / BASICS</div>
                <h2>Name your workspace.</h2>
                <p>
                  This is the home for your organization's staff,
                  departments, records, and settings.
                </p>

                <div className="onboarding-form">
                  <label>
                    Workspace name
                    <input
                      value={draft.workspaceName}
                      maxLength={60}
                      placeholder="e.g. Sonder Community"
                      onChange={(event) => {
                        const value = event.target.value;
                        setDraft((current) => ({
                          ...current,
                          workspaceName: value,
                          workspaceSlug: slugEdited
                            ? current.workspaceSlug
                            : makeSlug(value),
                        }));
                      }}
                    />
                  </label>

                  <label>
                    Workspace URL
                    <div className="onboarding-slug-field">
                      <span>afterglowhub.net/</span>
                      <input
                        value={draft.workspaceSlug}
                        maxLength={40}
                        placeholder="your-workspace"
                        onChange={(event) => {
                          setSlugEdited(true);
                          updateDraft(
                            "workspaceSlug",
                            makeSlug(event.target.value)
                          );
                        }}
                      />
                    </div>
                  </label>

                  <label>
                    Short description <span className="optional-label">OPTIONAL</span>
                    <textarea
                      value={draft.description}
                      maxLength={300}
                      rows={3}
                      placeholder="A short introduction to your organization..."
                      onChange={(event) =>
                        updateDraft("description", event.target.value)
                      }
                    />
                  </label>
                </div>
              </>
            )}

            {step === 2 && (
              <>
                <div className="onboarding-step-label">02 / OVERVIEW</div>
                <h2>Everything your team needs, in one place.</h2>
                <p>
                  Here's a quick introduction to the core tools available
                  in your Afterglow workspace.
                </p>

                <div className="onboarding-feature-list">
                  {features.map(({ icon: Icon, title, description }) => (
                    <div className="onboarding-feature" key={title}>
                      <span className="onboarding-feature-icon">
                        <Icon size={19} />
                      </span>
                      <div>
                        <b>{title}</b>
                        <p>{description}</p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="onboarding-info-note">
                  Your workspace starts with the essentials. You can
                  configure additional tools and settings after launch.
                </div>
              </>
            )}

            {step === 3 && (
              <>
                <div className="onboarding-step-label">03 / STRUCTURE</div>
                <h2>Set up your departments.</h2>
                <p>
                  Departments help organize your staff by responsibility.
                  You can rename, add, or remove departments later.
                </p>

                <label className="onboarding-label">
                  Department names
                  <textarea
                    rows={7}
                    value={draft.departments
                      .map((department) => department.name)
                      .join("\n")}
                    placeholder={"Staffing\nRelations\nModeration"}
                    onChange={(event) => {
                      const departments = event.target.value
                        .split("\n")
                        .map((name) => name.trim())
                        .filter(Boolean)
                        .slice(0, 20)
                        .map((name) => ({
                          name: name.slice(0, 60),
                          description: "",
                        }));

                      updateDraft("departments", departments);
                    }}
                  />
                </label>

                <div className="onboarding-info-note">
                  Enter one department per line. You can create up to
                  20 departments during setup.
                </div>

                <div className="onboarding-department-count">
                  {draft.departments.length} department
                  {draft.departments.length === 1 ? "" : "s"} configured
                </div>
              </>
            )}

            {step === 4 && (
              <>
                <div className="onboarding-step-label">04 / ACCESS</div>
                <h2>Choose your starting permissions.</h2>
                <p>
                  These are initial workspace preferences. You can refine
                  individual roles and permissions later.
                </p>

                <div className="onboarding-option-list">
                  <label className="onboarding-option">
                    <input
                      type="checkbox"
                      checked={draft.permissions.ownerFullAccess}
                      onChange={(event) =>
                        updateDraft("permissions", {
                          ...draft.permissions,
                          ownerFullAccess: event.target.checked,
                        })
                      }
                    />
                    <span>
                      <b>Owner has full access</b>
                      <small>
                        Workspace owners can manage all workspace settings.
                      </small>
                    </span>
                  </label>

                  <label className="onboarding-option">
                    <input
                      type="checkbox"
                      checked={draft.permissions.departmentLeadsManageMembers}
                      onChange={(event) =>
                        updateDraft("permissions", {
                          ...draft.permissions,
                          departmentLeadsManageMembers: event.target.checked,
                        })
                      }
                    />
                    <span>
                      <b>Department leads can manage their members</b>
                      <small>
                        Allow department leads to help maintain their team.
                      </small>
                    </span>
                  </label>

                  <label className="onboarding-option">
                    <input
                      type="checkbox"
                      checked={draft.permissions.membersViewDirectory}
                      onChange={(event) =>
                        updateDraft("permissions", {
                          ...draft.permissions,
                          membersViewDirectory: event.target.checked,
                        })
                      }
                    />
                    <span>
                      <b>Staff can view the staff directory</b>
                      <small>
                        Let workspace members see the organization's directory.
                      </small>
                    </span>
                  </label>

                  <label className="onboarding-option">
                    <input
                      type="checkbox"
                      checked={draft.permissions.membersSubmitNotices}
                      onChange={(event) =>
                        updateDraft("permissions", {
                          ...draft.permissions,
                          membersSubmitNotices: event.target.checked,
                        })
                      }
                    />
                    <span>
                      <b>Staff can submit inactivity notices</b>
                      <small>
                        Members can submit notices for owner review.
                      </small>
                    </span>
                  </label>
                </div>

                <div className="onboarding-info-note">
                  These preferences are saved with your workspace. They
                  do not yet create separate custom roles.
                </div>
              </>
            )}

            {step === 5 && (
              <>
                <div className="onboarding-step-label">05 / CONNECTIONS</div>
                <h2>Connect the tools you use.</h2>
                <p>
                  Integrations are optional. You can enable these
                  preferences now and complete the actual connection
                  from your workspace settings later.
                </p>

                <div className="onboarding-integration-list">
                  <label className="onboarding-integration">
                    <span className="onboarding-integration-mark">D</span>
                    <span>
                      <b>Discord</b>
                      <small>
                        Prepare to connect your community server.
                      </small>
                    </span>
                    <input
                      type="checkbox"
                      checked={draft.integrations.discord}
                      onChange={(event) =>
                        updateDraft("integrations", {
                          ...draft.integrations,
                          discord: event.target.checked,
                        })
                      }
                    />
                  </label>

                  <label className="onboarding-integration">
                    <span className="onboarding-integration-mark">R</span>
                    <span>
                      <b>Roblox</b>
                      <small>
                        Prepare to connect your Roblox group.
                      </small>
                    </span>
                    <input
                      type="checkbox"
                      checked={draft.integrations.roblox}
                      onChange={(event) =>
                        updateDraft("integrations", {
                          ...draft.integrations,
                          roblox: event.target.checked,
                        })
                      }
                    />
                  </label>
                </div>

                <div className="onboarding-info-note">
                  Selecting an integration here does not authorize or
                  connect an external account. You'll complete that
                  securely from the Integrations page.
                </div>
              </>
            )}

            {step === 6 && (
              <>
                <div className="onboarding-step-label">06 / PREFERENCES</div>
                <h2>Make Afterglow yours.</h2>
                <p>
                  Set a few defaults for how your workspace should look
                  and how you'd like to stay informed.
                </p>

                <div className="onboarding-form">
                  <label>
                    Workspace timezone
                    <select
                      value={draft.timezone}
                      onChange={(event) =>
                        updateDraft("timezone", event.target.value)
                      }
                    >
                      <option value="UTC">UTC</option>
                      <option value="America/New_York">Eastern Time</option>
                      <option value="America/Chicago">Central Time</option>
                      <option value="America/Denver">Mountain Time</option>
                      <option value="America/Los_Angeles">Pacific Time</option>
                      <option value="Europe/London">London</option>
                      <option value="Europe/Paris">Central European Time</option>
                      <option value="Asia/Tokyo">Japan Standard Time</option>
                      <option value="Australia/Sydney">Sydney</option>
                    </select>
                  </label>

                  <label>
                    Workspace accent color
                    <div className="onboarding-color-field">
                      <input
                        type="color"
                        value={draft.preferences.brandColor}
                        onChange={(event) =>
                          updateDraft("preferences", {
                            ...draft.preferences,
                            brandColor: event.target.value,
                          })
                        }
                      />
                      <span>{draft.preferences.brandColor}</span>
                    </div>
                  </label>
                </div>

                <div className="onboarding-option-list">
                  <label className="onboarding-option">
                    <input
                      type="checkbox"
                      checked={draft.preferences.inactivityReminders}
                      onChange={(event) =>
                        updateDraft("preferences", {
                          ...draft.preferences,
                          inactivityReminders: event.target.checked,
                        })
                      }
                    />
                    <span>
                      <b>Inactivity reminders</b>
                      <small>Keep track of pending inactivity notices.</small>
                    </span>
                  </label>

                  <label className="onboarding-option">
                    <input
                      type="checkbox"
                      checked={draft.preferences.activityNotifications}
                      onChange={(event) =>
                        updateDraft("preferences", {
                          ...draft.preferences,
                          activityNotifications: event.target.checked,
                        })
                      }
                    />
                    <span>
                      <b>Workspace activity notifications</b>
                      <small>Stay informed about important changes.</small>
                    </span>
                  </label>

                  <label className="onboarding-option">
                    <input
                      type="checkbox"
                      checked={draft.preferences.weeklySummary}
                      onChange={(event) =>
                        updateDraft("preferences", {
                          ...draft.preferences,
                          weeklySummary: event.target.checked,
                        })
                      }
                    />
                    <span>
                      <b>Weekly workspace summary</b>
                      <small>Enable a weekly overview preference.</small>
                    </span>
                  </label>
                </div>
              </>
            )}

            {step === 7 && (
              <>
                <div className="onboarding-step-label">07 / FINAL REVIEW</div>
                <h2>You're ready to launch.</h2>
                <p>
                  Take a moment to review your workspace details.
                  You can adjust these settings after setup.
                </p>

                <div className="onboarding-review">
                  <div>
                    <small>WORKSPACE</small>
                    <b>{draft.workspaceName || "Unnamed workspace"}</b>
                    <span>
                      afterglowhub.net/{draft.workspaceSlug || "your-workspace"}
                    </span>
                  </div>

                  <div>
                    <small>DEPARTMENTS</small>
                    <b>{draft.departments.length} configured</b>
                    <span>
                      {draft.departments.map((item) => item.name).join(", ") ||
                        "No departments added"}
                    </span>
                  </div>

                  <div>
                    <small>INTEGRATIONS</small>
                    <b>
                      {[
                        draft.integrations.discord && "Discord",
                        draft.integrations.roblox && "Roblox",
                      ]
                        .filter(Boolean)
                        .join(" and ") || "None selected"}
                    </b>
                    <span>Connections can be completed after launch.</span>
                  </div>

                  <div>
                    <small>TIMEZONE</small>
                    <b>{draft.timezone}</b>
                    <span>Used for workspace date and time preferences.</span>
                  </div>
                </div>

                <div className="onboarding-launch-note">
                  <CheckCircle2 size={18} />
                  <span>
                    Your workspace will be created under your account.
                    You'll be added as its owner.
                  </span>
                </div>
              </>
            )}

            {error && (
              <div className="onboarding-error" role="alert">
                {error}
              </div>
            )}

            <div className="onboarding-actions">
              <button
                className="button secondary"
                onClick={previousStep}
                disabled={step === 1 || saving || launching}
              >
                <ArrowLeft size={15} />
                Back
              </button>

              {step < 7 ? (
                <button
                  className="button primary"
                  onClick={nextStep}
                  disabled={saving || launching}
                >
                  Continue
                  <ArrowRight size={15} />
                </button>
              ) : (
                <button
                  className="button primary"
                  onClick={launchWorkspace}
                  disabled={launching || saving}
                >
                  {launching ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      Creating workspace...
                    </>
                  ) : (
                    <>
                      Launch workspace
                      <Check size={16} />
                    </>
                  )}
                </button>
              )}
            </div>
          </section>
        </div>

        <p className="onboarding-footer">
          Your progress is saved automatically. You can finish setting
          up your integrations and refine your workspace later.
        </p>
      </div>
    </main>
  );
}
