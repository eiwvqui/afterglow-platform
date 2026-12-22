
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  ArrowLeft,
  Users,
  Network,
  BookOpen,
  ShieldCheck,
  Plus,
  Search,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { manageWorkspace } from "./actions";
import styles from "./manage.module.css";

type Staff = {
  id: string;
  user_id: string;
  display_name: string;
  title: string | null;
  status: string;
  joined_at: string;
};

type Department = {
  id: string;
  name: string;
  description: string | null;
  color: string;
  archived: boolean;
};

type Assignment = {
  department_id: string;
  member_id: string;
  is_lead: boolean;
};

type Category = {
  id: string;
  name: string;
  color: string;
};

type RecordEntry = {
  id: string;
  subject_member_id: string | null;
  actor_user_id: string | null;
  entry_type: string;
  title: string;
  details: string | null;
  category_id: string | null;
  created_at: string;
};

type PageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{
    tab?: string;
    q?: string;
    member?: string;
    saved?: string;
    error?: string;
  }>;
};

const recordTypes = [
  "General note",
  "Recognition",
  "Verbal warning",
  "Written warning",
  "Final warning",
  "Suspension",
  "Promotion",
  "Demotion",
  "Dismissal",
  "Other",
];

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Unknown";

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default async function ManagementPage({
  params,
  searchParams,
}: PageProps) {
  const { id } = await params;
  const query = await searchParams;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: workspace, error: workspaceError } =
    await supabase
      .from("workspaces")
      .select("id, name, owner_id")
      .eq("id", id)
      .maybeSingle();

  if (workspaceError) {
    console.error("[Afterglow] Management workspace", workspaceError);
    throw new Error("Unable to load workspace.");
  }

  if (!workspace) notFound();

  if (workspace.owner_id !== user.id) {
    redirect(`/dashboard/workspace/${id}`);
  }

  const results = await Promise.all([
    supabase.rpc("workspace_staff_directory", {
      target_workspace: id,
    }),

    supabase
      .from("departments")
      .select("id, name, description, color, archived")
      .eq("workspace_id", id)
      .order("name"),

    supabase
      .from("logbook_categories")
      .select("id, name, color")
      .eq("workspace_id", id)
      .order("name"),

    supabase
      .from("logbook_entries")
      .select(
        "id, subject_member_id, actor_user_id, entry_type, title, details, category_id, created_at"
      )
      .eq("workspace_id", id)
      .order("created_at", { ascending: false }),
  ]);

  if (results.some((result) => result.error)) {
    console.error(
      "[Afterglow] Management queries failed",
      results.map((result) => result.error)
    );

    throw new Error("Unable to load management information.");
  }

  const staff = (results[0].data ?? []) as Staff[];
  const departments = (results[1].data ?? []) as Department[];
  const categories = (results[2].data ?? []) as Category[];
  const records = (results[3].data ?? []) as RecordEntry[];

  let assignments: Assignment[] = [];

  if (departments.length > 0) {
    const { data, error } = await supabase
      .from("department_members")
      .select("department_id, member_id, is_lead")
      .in(
        "department_id",
        departments.map((department) => department.id)
      );

    if (error) {
      console.error("[Afterglow] Department assignments", error);
      throw new Error("Unable to load department assignments.");
    }

    assignments = (data ?? []) as Assignment[];
  }

  const tab = ["staff", "departments", "logbooks"].includes(
    query.tab ?? ""
  )
    ? query.tab
    : "staff";

  const search = (query.q ?? "").toLowerCase();
  const path = `/dashboard/workspace/${id}/manage`;
  const action = manageWorkspace.bind(null, id);

  const staffName = (memberId: string | null) =>
    staff.find((member) => member.id === memberId)?.display_name ??
    "Unknown staff member";

  const filteredStaff = staff.filter((member) =>
    `${member.display_name} ${member.title ?? ""} ${member.status}`
      .toLowerCase()
      .includes(search)
  );

  const filteredRecords = records.filter((record) => {
    const matchesMember =
      !query.member || record.subject_member_id === query.member;

    const matchesSearch =
      `${record.title} ${record.entry_type} ${record.details ?? ""} ${staffName(record.subject_member_id)}`
        .toLowerCase()
        .includes(search);

    return matchesMember && matchesSearch;
  });

  const navigation = [
    { key: "staff", label: "Staff", icon: Users },
    { key: "departments", label: "Departments", icon: Network },
    { key: "logbooks", label: "Logbooks", icon: BookOpen },
  ];

  return (
    <main className={styles.shell}>
      <aside className={styles.sidebar}>
        <Link href="/dashboard" className={styles.brand}>
          afterglow<span>.</span>
        </Link>

        <Link
          href={`/dashboard/workspace/${id}`}
          className={styles.back}
        >
          <ArrowLeft size={16} />
          Workspace overview
        </Link>

        <div className={styles.workspace}>
          <div className={styles.avatar}>
            {workspace.name.charAt(0).toUpperCase()}
          </div>
          <div>
            <strong>{workspace.name}</strong>
            <small>Workspace management</small>
          </div>
        </div>

        <div className={styles.navLabel}>MANAGEMENT</div>

        {navigation.map((item) => {
          const Icon = item.icon;

          return (
            <Link
              key={item.key}
              href={`${path}?tab=${item.key}`}
              className={`${styles.navItem} ${
                tab === item.key ? styles.active : ""
              }`}
            >
              <Icon size={18} />
              {item.label}
            </Link>
          );
        })}

        <div className={styles.ownerNote}>
          <ShieldCheck size={18} />
          Owner access
        </div>
      </aside>

      <section className={styles.main}>
        <header className={styles.header}>
          <div>
            <small className={styles.eyebrow}>
              WORKSPACE MANAGEMENT
            </small>

            <h1>
              {tab === "staff"
                ? "Staff management"
                : tab === "departments"
                ? "Departments"
                : "Logbooks"}
            </h1>

            <p>
              {tab === "staff"
                ? "Manage the people who make up your team."
                : tab === "departments"
                ? "Organize your team and its responsibilities."
                : "Maintain a clear record of staff activity and conduct."}
            </p>
          </div>
        </header>

        {query.saved === "1" && (
          <div className={styles.success}>
            Your changes have been saved.
          </div>
        )}

        {query.error && (
          <div className={styles.error}>{query.error}</div>
        )}

        {tab === "staff" && (
          <>
            <div className={styles.stats}>
              <article>
                <small>Total staff</small>
                <strong>{staff.length}</strong>
              </article>

              <article>
                <small>Active staff</small>
                <strong>
                  {staff.filter((m) => m.status === "active").length}
                </strong>
              </article>

              <article>
                <small>Inactive staff</small>
                <strong>
                  {staff.filter((m) => m.status === "inactive").length}
                </strong>
              </article>
            </div>

            <details className={styles.panel}>
              <summary>
                <Plus size={17} />
                Add staff member
              </summary>

              <form action={action} className={styles.form}>
                <input type="hidden" name="action" value="addStaff" />
                <input type="hidden" name="tab" value="staff" />

                <p className={styles.muted}>
                  The user must already have an Afterglow account.
                </p>

                <label>
                  Discord user ID
                  <input
                    name="discordId"
                    placeholder="Enter Discord user ID"
                    required
                    pattern="[0-9]{17,20}"
                  />
                </label>

                <label>
                  Staff title
                  <input
                    name="title"
                    placeholder="Support Associate"
                    maxLength={80}
                    required
                  />
                </label>

                <button type="submit">Add staff member</button>
              </form>
            </details>

            <form method="get" className={styles.search}>
              <input type="hidden" name="tab" value="staff" />
              <Search size={18} />
              <input
                name="q"
                defaultValue={query.q}
                placeholder="Search staff members..."
              />
              <button type="submit">Search</button>
            </form>

            <div className={styles.list}>
              {filteredStaff.map((member) => {
                const isOwner = member.user_id === workspace.owner_id;

                const memberDepartments = assignments
                  .filter((a) => a.member_id === member.id)
                  .map((a) =>
                    departments.find((d) => d.id === a.department_id)
                  )
                  .filter(Boolean);

                return (
                  <details key={member.id} className={styles.panel}>
                    <summary className={styles.person}>
                      <div className={styles.avatar}>
                        {member.display_name.charAt(0).toUpperCase()}
                      </div>

                      <div className={styles.personInfo}>
                        <strong>{member.display_name}</strong>
                        <small>
                          {isOwner
                            ? "Workspace owner"
                            : member.title || "Staff member"}
                        </small>
                      </div>

                      <span className={styles.status}>
                        {member.status}
                      </span>
                    </summary>

                    <div className={styles.detailBody}>
                      <p className={styles.muted}>
                        Joined {formatDate(member.joined_at)}
                      </p>

                      <div className={styles.tags}>
                        {memberDepartments.map((department) => (
                          <span key={department?.id}>
                            {department?.name}
                          </span>
                        ))}
                      </div>

                      {!isOwner && (
                        <form action={action} className={styles.form}>
                          <input
                            type="hidden"
                            name="action"
                            value="updateStaff"
                          />
                          <input
                            type="hidden"
                            name="tab"
                            value="staff"
                          />
                          <input
                            type="hidden"
                            name="memberId"
                            value={member.id}
                          />

                          <label>
                            Staff title
                            <input
                              name="title"
                              defaultValue={member.title ?? ""}
                              required
                              maxLength={80}
                            />
                          </label>

                          <label>
                            Employment status
                            <select
                              name="status"
                              defaultValue={member.status}
                            >
                              <option value="active">Active</option>
                              <option value="inactive">Inactive</option>
                              <option value="departed">Departed</option>
                            </select>
                          </label>

                          <button type="submit">Save staff details</button>
                        </form>
                      )}

                      <Link
                        className={styles.textLink}
                        href={`${path}?tab=logbooks&member=${member.id}`}
                      >
                        View disciplinary and activity history (
                        {
                          records.filter(
                            (r) => r.subject_member_id === member.id
                          ).length
                        }
                        )
                      </Link>
                    </div>
                  </details>
                );
              })}

              {filteredStaff.length === 0 && (
                <div className={styles.empty}>No staff members found.</div>
              )}
            </div>
          </>
        )}

        {tab === "departments" && (
          <>
            <details className={styles.panel}>
              <summary>
                <Plus size={17} />
                Create department
              </summary>

              <form action={action} className={styles.form}>
                <input
                  type="hidden"
                  name="action"
                  value="createDepartment"
                />
                <input type="hidden" name="tab" value="departments" />

                <label>
                  Department name
                  <input name="name" required maxLength={80} />
                </label>

                <label>
                  Description
                  <textarea name="description" maxLength={1000} />
                </label>

                <label>
                  Department color
                  <input
                    type="color"
                    name="color"
                    defaultValue="#bd7599"
                  />
                </label>

                <button type="submit">Create department</button>
              </form>
            </details>

            <div className={styles.list}>
              {departments.map((department) => {
                const members = assignments.filter(
                  (a) => a.department_id === department.id
                );

                return (
                  <article key={department.id} className={styles.panel}>
                    <div className={styles.departmentHeader}>
                      <div
                        className={styles.departmentIcon}
                        style={{
                          backgroundColor: department.color,
                        }}
                      >
                        <Network size={20} />
                      </div>

                      <div>
                        <h2>{department.name}</h2>
                        <p className={styles.muted}>
                          {members.length} assigned staff
                          {department.archived ? " · Archived" : ""}
                        </p>
                      </div>
                    </div>

                    <p className={styles.description}>
                      {department.description || "No description provided."}
                    </p>

                    <details className={styles.innerDetails}>
                      <summary>Edit department</summary>

                      <form action={action} className={styles.form}>
                        <input
                          type="hidden"
                          name="action"
                          value="updateDepartment"
                        />
                        <input
                          type="hidden"
                          name="tab"
                          value="departments"
                        />
                        <input
                          type="hidden"
                          name="departmentId"
                          value={department.id}
                        />

                        <label>
                          Name
                          <input
                            name="name"
                            defaultValue={department.name}
                            required
                            maxLength={80}
                          />
                        </label>

                        <label>
                          Description
                          <textarea
                            name="description"
                            defaultValue={department.description ?? ""}
                            maxLength={1000}
                          />
                        </label>

                        <label>
                          Color
                          <input
                            type="color"
                            name="color"
                            defaultValue={department.color}
                          />
                        </label>

                        <label className={styles.checkbox}>
                          <input
                            type="checkbox"
                            name="archived"
                            defaultChecked={department.archived}
                          />
                          Archive department
                        </label>

                        <button type="submit">Save department</button>
                      </form>
                    </details>

                    <div className={styles.memberList}>
                      <h3>Department members</h3>

                      {members.map((assignment) => (
                        <div
                          className={styles.memberRow}
                          key={assignment.member_id}
                        >
                          <div>
                            <strong>
                              {staffName(assignment.member_id)}
                            </strong>
                            <small>
                              {assignment.is_lead
                                ? "Department lead"
                                : "Department member"}
                            </small>
                          </div>

                          <form action={action}>
                            <input
                              type="hidden"
                              name="action"
                              value="removeAssignment"
                            />
                            <input
                              type="hidden"
                              name="tab"
                              value="departments"
                            />
                            <input
                              type="hidden"
                              name="departmentId"
                              value={department.id}
                            />
                            <input
                              type="hidden"
                              name="memberId"
                              value={assignment.member_id}
                            />

                            <button
                              className={styles.secondaryButton}
                              type="submit"
                            >
                              Remove
                            </button>
                          </form>
                        </div>
                      ))}

                      {members.length === 0 && (
                        <p className={styles.muted}>
                          No staff assigned yet.
                        </p>
                      )}
                    </div>

                    {!department.archived && (
                      <details className={styles.innerDetails}>
                        <summary>Assign staff member</summary>

                        <form action={action} className={styles.form}>
                          <input
                            type="hidden"
                            name="action"
                            value="assignStaff"
                          />
                          <input
                            type="hidden"
                            name="tab"
                            value="departments"
                          />
                          <input
                            type="hidden"
                            name="departmentId"
                            value={department.id}
                          />

                          <label>
                            Staff member
                            <select name="memberId" required>
                              <option value="">Select staff</option>

                              {staff
                                .filter((m) => m.status === "active")
                                .map((member) => (
                                  <option
                                    key={member.id}
                                    value={member.id}
                                  >
                                    {member.display_name}
                                  </option>
                                ))}
                            </select>
                          </label>

                          <label className={styles.checkbox}>
                            <input type="checkbox" name="isLead" />
                            Department lead
                          </label>

                          <button type="submit">Save assignment</button>
                        </form>
                      </details>
                    )}
                  </article>
                );
              })}

              {departments.length === 0 && (
                <div className={styles.empty}>
                  Create your first department to get started.
                </div>
              )}
            </div>
          </>
        )}

        {tab === "logbooks" && (
          <>
            <div className={styles.stats}>
              <article>
                <small>Total records</small>
                <strong>{records.length}</strong>
              </article>

              <article>
                <small>Categories</small>
                <strong>{categories.length}</strong>
              </article>

              <article>
                <small>Warnings</small>
                <strong>
                  {
                    records.filter((r) =>
                      r.entry_type.toLowerCase().includes("warning")
                    ).length
                  }
                </strong>
              </article>
            </div>

            <details className={styles.panel}>
              <summary>
                <Plus size={17} />
                Create record
              </summary>

              <form action={action} className={styles.form}>
                <input
                  type="hidden"
                  name="action"
                  value="createRecord"
                />
                <input type="hidden" name="tab" value="logbooks" />

                <label>
                  Staff member
                  <select
                    name="memberId"
                    defaultValue={query.member ?? ""}
                    required
                  >
                    <option value="">Select staff member</option>

                    {staff.map((member) => (
                      <option key={member.id} value={member.id}>
                        {member.display_name}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Record type
                  <select name="entryType" required>
                    {recordTypes.map((type) => (
                      <option key={type}>{type}</option>
                    ))}
                  </select>
                </label>

                <label>
                  Category
                  <select name="categoryId">
                    <option value="">Uncategorized</option>

                    {categories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Record title
                  <input name="title" required maxLength={150} />
                </label>

                <label>
                  Reason and details
                  <textarea
                    name="details"
                    required
                    maxLength={4000}
                    rows={5}
                  />
                </label>

                <p className={styles.muted}>
                  Records are permanent and visible to the workspace owner.
                  Creating a record does not automatically change a staff
                  title or status.
                </p>

                <button type="submit">Save record</button>
              </form>
            </details>

            <details className={styles.panel}>
              <summary>
                <Plus size={17} />
                Create logbook category
              </summary>

              <form action={action} className={styles.form}>
                <input
                  type="hidden"
                  name="action"
                  value="createCategory"
                />
                <input type="hidden" name="tab" value="logbooks" />

                <label>
                  Category name
                  <input name="name" required maxLength={80} />
                </label>

                <label>
                  Category color
                  <input
                    type="color"
                    name="color"
                    defaultValue="#bd7599"
                  />
                </label>

                <button type="submit">Create category</button>
              </form>

              <div className={styles.tags}>
                {categories.map((category) => (
                  <span key={category.id}>
                    <i
                      className={styles.colorDot}
                      style={{ backgroundColor: category.color }}
                    />
                    {category.name}
                  </span>
                ))}
              </div>
            </details>

            <form method="get" className={styles.filter}>
              <input type="hidden" name="tab" value="logbooks" />

              <input
                name="q"
                defaultValue={query.q}
                placeholder="Search records..."
              />

              <select name="member" defaultValue={query.member ?? ""}>
                <option value="">All staff members</option>

                {staff.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.display_name}
                  </option>
                ))}
              </select>

              <button type="submit">Filter</button>
            </form>

            <div className={styles.list}>
              {filteredRecords.map((record) => {
                const category = categories.find(
                  (c) => c.id === record.category_id
                );

                const issuer = staff.find(
                  (m) => m.user_id === record.actor_user_id
                );

                return (
                  <article className={styles.panel} key={record.id}>
                    <div className={styles.recordHeader}>
                      <div className={styles.tags}>
                        <span>{record.entry_type}</span>

                        {category && (
                          <span>
                            <i
                              className={styles.colorDot}
                              style={{ backgroundColor: category.color }}
                            />
                            {category.name}
                          </span>
                        )}
                      </div>

                      <small>{formatDate(record.created_at)}</small>
                    </div>

                    <h2>{record.title}</h2>

                    <p className={styles.muted}>
                      Regarding {staffName(record.subject_member_id)}
                    </p>

                    <p className={styles.recordDetails}>
                      {record.details}
                    </p>

                    <div className={styles.recordFooter}>
                      Issued by {issuer?.display_name ?? "Unknown issuer"}
                    </div>
                  </article>
                );
              })}

              {filteredRecords.length === 0 && (
                <div className={styles.empty}>
                  No matching logbook records.
                </div>
              )}
            </div>
          </>
        )}

        <footer className={styles.footer}>
          afterglow. — People management, simplified.
        </footer>
      </section>
    </main>
  );
}
