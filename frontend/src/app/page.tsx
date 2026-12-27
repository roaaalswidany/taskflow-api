"use client";
import { useRef } from "react";
import { useRouter } from "next/navigation";
import { ConfirmDialog, Dialog } from "@/components/Dialog";
import { TaskForm, TaskValues } from "@/components/TaskForm";
import { Select } from "@/components/Select";
import { Icon } from "@/components/Icon";
import { useToast } from "@/components/Toast";

import { useCallback, useEffect, useState } from "react";
import { api, ApiError, Status, Task } from "@/components/api";

type List = { tasks: Task[]; pagination: { total: number; totalPages: number } };
const labels: Record<Status, string> = {
  TODO: "To do",
  IN_PROGRESS: "In progress",
  DONE: "Completed",
};
const statuses = Object.keys(labels) as Status[];
const statusColors: Record<Status, string> = {
  TODO: "#e8a44a",
  IN_PROGRESS: "#0f9d8a",
  DONE: "#82958d",
};

function Brand() {
  return (
    <div className="brand">
      <div className="brand-mark">T</div>
      <div className="brand-copy">
        <div className="brand-name">TaskFlow</div>
        <span className="brand-caption">Work, in rhythm</span>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const [query, setQuery] = useState({
    search: "",
    status: "",
    sortBy: "createdAt",
    order: "desc",
    page: 1,
  });
  const [list, setList] = useState<List>();
  const [counts, setCounts] = useState([0, 0, 0]);
  const [editing, setEditing] = useState<Task | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [deleting, setDeleting] = useState<Task | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [discarding, setDiscarding] = useState(false);
  const [dirty, setDirty] = useState(false);
  const latest = useRef(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const router = useRouter();
  const toast = useToast();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const handle = useCallback((e: unknown) => {
    const message = (e as Error).message;
    if (e instanceof ApiError && e.status === 401) {
      toast("info", "Your session ended. Log in again.");
      router.replace("/login");
    } else toast("error", message);
    return message;
  }, [router, toast]);

  const load = useCallback(async () => {
    const request = ++latest.current;
    const params = new URLSearchParams(
      Object.entries(query).filter(([, v]) => v !== "").map(([k, v]) => [k, String(v)]),
    );
    try {
      const [data, ...byStatus] = await Promise.all([
        api<List>(`tasks?${params}`),
        ...statuses.map((s) => api<List>(`tasks?limit=1&status=${s}`)),
      ]);
      if (request !== latest.current) return; // a newer search or filter won
      const last = Math.max(data.pagination.totalPages, 1);
      if (query.page > last) return setQuery((q) => ({ ...q, page: last }));
      setList(data); setError("");
      setCounts(byStatus.map((r) => r.pagination.total));
    } catch (e) {
      if (request === latest.current) setError(handle(e));
    }
  }, [query, handle]);

  useEffect(() => { void load(); }, [load]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  async function run(action: () => Promise<unknown>, done: string) {
    setBusy(true);
    try { await action(); toast("success", done); await load(); } catch (e) { handle(e); }
    setBusy(false);
  }

  async function create(f: TaskValues) {
    try { await api("tasks", "POST", { title: f.title, description: f.description || undefined, dueDate: f.dueDate || undefined }); }
    catch (e) { handle(e); throw e; }
    closeEditor();
    toast("success", "Task added");
    await load();
  }

  function closeEditor() { setModalOpen(false); setEditing(null); setDirty(false); setDiscarding(false); }

  async function update(f: TaskValues) {
    try { await api(`tasks/${editing!.id}`, "PATCH", { title: f.title, description: f.description || null, dueDate: f.dueDate || null }); }
    catch (e) { handle(e); throw e; }
    closeEditor();
    toast("success", "Changes saved");
    await load();
  }

  async function remove() {
    const task = deleting!;
    await run(() => api(`tasks/${task.id}`, "DELETE"), "Task deleted");
    setDeleting(null);
    setTimeout(() => heading.current?.focus());
  }

  async function logout() {
    try {
      await api("auth/logout", "POST");
      toast("success", "Logged out");
      router.replace("/login");
    } catch (e) { handle(e); setLeaving(false); }
  }

  function openNewTask() {
    setEditing(null);
    setModalOpen(true);
    setError("");
  }

  function openEditTask(task: Task) {
    setEditing(task);
    setModalOpen(true);
    setError("");
  }

  const setFilter = (patch: Partial<typeof query>) =>
    setQuery((current) => ({ ...current, page: 1, ...patch }));

  const total = counts.reduce((sum, count) => sum + count, 0);
  const completed = counts[2] ?? 0;
  const completion = total ? Math.round((completed / total) * 100) : 0;

  const stats = [
    { label: "All tasks", value: total, note: "Across your workspace", symbol: "▤", tint: "#eaf1f4", color: "#466777" },
    { label: "To do", value: counts[0] ?? 0, note: "Ready when you are", symbol: "◷", tint: "#fff4e4", color: "#c28737" },
    { label: "In progress", value: counts[1] ?? 0, note: "Currently underway", symbol: "↗", tint: "#e7f5f1", color: "#0f9d8a" },
    { label: "Completed", value: `${completion}%`, note: `${completed} tasks finished`, symbol: "✓", tint: "#edf1ec", color: "#718b78" },
  ];

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Brand />
        <div className="side-label">Workspace</div>
        <nav aria-label="Filter by status">
          {([["", "All tasks"], ...statuses.map((v) => [v, labels[v]])] as [string, string][]).map(([value, label]) => (
            <button key={value} className={`side-link ${query.status === value ? "active" : ""}`} aria-pressed={query.status === value} onClick={() => setFilter({ status: value })}>{label}</button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <strong>Your personal space</strong>
          A calmer way to keep work moving.
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumb">Workspace <span style={{ margin: "0 7px", color: "#b6bfbd" }}>/</span> <strong>Overview</strong></div>
          <div className="top-actions">
            
            <button className="logout" onClick={() => setLeaving(true)}><Icon name="logout" className="icon-logout" />Sign out</button>
          </div>
        </header>

        <section className="page-heading">
          <div>
            <p className="eyebrow">Your workspace</p>
            <h1 ref={heading} tabIndex={-1}>Good to see you.</h1>
            <p>Make room for focused work. One task at a time.</p>
          </div>
          <button className="primary-btn" onClick={openNewTask}><span style={{ fontSize: 17, lineHeight: 0 }}>＋</span> Create a task</button>
        </section>

        <section className="stats-grid" aria-label="Task statistics">
          {stats.map((stat) => (
            <article className="stat-card" key={stat.label} style={{ "--stat-tint": stat.tint, "--stat-color": stat.color } as React.CSSProperties}>
              <div className="stat-top"><span>{stat.label}</span><span className="stat-symbol">{stat.symbol}</span></div>
              <div className="stat-value">{stat.value}</div>
              <div className="stat-foot">{stat.note}</div>
            </article>
          ))}
        </section>

        <section className="workspace-grid">
          <div className="panel task-panel">
            <div className="panel-heading">
              <div>
                <h2>Your tasks</h2>
                <p>A clear view of what needs your attention.</p>
              </div>
              <span className="task-count">{list?.pagination.total ?? 0} total</span>
            </div>

            <div className="filters">
              <input className="control" type="search" aria-label="Search tasks" placeholder="⌕  Search tasks..." value={query.search} onChange={(e) => setFilter({ search: e.target.value })} />
              <Select className="control" aria-label="Filter by status" value={query.status} onChange={(e) => setFilter({ status: e.target.value })}>
                <option value="">Every status</option>
                {statuses.map((status) => <option key={status} value={status}>{labels[status]}</option>)}
              </Select>
              <Select className="control" aria-label="Sort tasks" value={query.sortBy} onChange={(e) => setFilter({ sortBy: e.target.value })}>
                <option value="createdAt">Date created</option><option value="dueDate">Due date</option><option value="title">Task name</option>
              </Select>
              <Select className="control" aria-label="Sort order" value={query.order} onChange={(e) => setFilter({ order: e.target.value })}>
                <option value="desc">Descending</option><option value="asc">Ascending</option>
              </Select>
            </div>

            {error && <div className="alert" role="alert">{error} <button className="secondary-btn" onClick={() => void load()}>Try again</button></div>}
            {!list ? (!error && 
              <div className="empty-state"><div className="empty-icon">◌</div><h3>Getting your workspace ready</h3><p>Your tasks will appear here in just a moment.</p></div>
            ) : list.tasks.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">✳</div>
                <h3>{query.search || query.status ? "No matching tasks" : "A fresh start."}</h3>
                <p>{query.search || query.status ? "Try changing your search or filters." : "Create your first task and give your day a little direction."}</p>
                {!query.search && !query.status && <button className="primary-btn" onClick={openNewTask}>Create your first task</button>}
              </div>
            ) : (
              <div className="task-list">
                {list.tasks.map((task) => (
                  <article className="task-row" key={task.id}>
                    <div>
                      <p dir="auto" className="task-title">{task.title}</p>
                      {task.description && <p dir="auto" className="task-description">{task.description}</p>}
                      {task.dueDate && <span className="task-due">◷ Due {task.dueDate.slice(0, 10)}</span>}
                    </div>
                    <Select
                      wrapperClass="status-cell"
                      className="status-select"
                      aria-label={`Status of ${task.title}`}
                      value={task.status}
                      disabled={busy}
                      onChange={(e) => void run(() => api(`tasks/${task.id}`, "PATCH", { status: e.target.value }), "Status updated")}
                      style={{ borderColor: `${statusColors[task.status]}55` }}
                    >
                      {statuses.map((status) => <option key={status} value={status}>{labels[status]}</option>)}
                    </Select>
                    <div className="task-actions">
                      <button className="icon-btn" aria-label={`Edit ${task.title}`} title="Edit task" onClick={() => openEditTask(task)}><Icon name="edit" /></button>
                      <button className="icon-btn delete" aria-label={`Delete ${task.title}`} title="Delete task" disabled={busy} onClick={() => setDeleting(task)}><Icon name="trash" /></button>
                    </div>
                  </article>
                ))}
              </div>
            )}

            {list && list.pagination.totalPages > 1 && (
              <nav className="pagination" aria-label="Task pagination">
                <button disabled={query.page <= 1} onClick={() => setFilter({ page: query.page - 1 })}>← Previous</button>
                <span>Page {query.page} of {list.pagination.totalPages}</span>
                <button disabled={query.page >= list.pagination.totalPages} onClick={() => setFilter({ page: query.page + 1 })}>Next →</button>
              </nav>
            )}
          </div>

          <aside className="panel side-panel">
            <div>
              <h3>Progress overview</h3>
              <p className="sub">Your momentum at a glance.</p>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                <strong style={{ fontSize: 25, letterSpacing: "-1px" }}>{completion}%</strong>
                <span style={{ color: "var(--muted)", fontSize: 10 }}>completed</span>
              </div>
              <div className="progress-track"><div className="progress-fill" style={{ width: `${completion}%` }} /></div>
              <div className="progress-meta"><span>{completed} of {total} tasks</span><span>{total - completed} remaining</span></div>
            </div>
            <div className="breakdown">
              <h3>Task breakdown</h3>
              {statuses.map((status, index) => (
                <div className="breakdown-row" key={status}>
                  <span className="breakdown-label"><i className="dot" style={{ "--dot": statusColors[status] } as React.CSSProperties} />{labels[status]}</span>
                  <strong>{counts[index] ?? 0}</strong>
                </div>
              ))}
            </div>
            <div className="tip-card">
              <strong>✦ A small reminder</strong>
              <p>Progress is built one completed task at a time. Keep your next step clear and achievable.</p>
            </div>
          </aside>
        </section>
      </main>

      {modalOpen && (
        <Dialog title={editing ? "Edit task" : "Create a task"} onClose={() => (dirty ? setDiscarding(true) : closeEditor())}>
          <TaskForm task={editing ?? undefined} submitLabel={editing ? "Save changes" : "Create task"} onSubmit={editing ? update : create} onDirty={setDirty} onCancel={() => (dirty ? setDiscarding(true) : closeEditor())} />
        </Dialog>
      )}
      {discarding && <ConfirmDialog title="Discard changes?" message="Your edits have not been saved." confirmLabel="Discard" onConfirm={closeEditor} onCancel={() => setDiscarding(false)} />}
      {deleting && <ConfirmDialog title="Delete task?" message={<><bdi>{deleting.title}</bdi> will be permanently deleted.</>} confirmLabel="Delete task" onConfirm={remove} onCancel={() => setDeleting(null)} />}
      {leaving && <ConfirmDialog title="Log out?" message="You will need your password to log in again." confirmLabel="Log out" onConfirm={logout} onCancel={() => setLeaving(false)} />}
    </div>
  );
}
