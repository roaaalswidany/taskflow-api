"use client";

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
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const handle = useCallback((e: unknown) => {
    if (e instanceof ApiError && e.status === 401) {
      window.location.assign("/login");
      return;
    }
    setError(e instanceof Error ? e.message : "Something went wrong. Please try again.");
  }, []);

  const load = useCallback(async () => {
    const params = new URLSearchParams(
      Object.entries(query)
        .filter(([, value]) => value !== "")
        .map(([key, value]) => [key, String(value)]),
    );
    try {
      const [data, ...byStatus] = await Promise.all([
        api<List>(`tasks?${params}`),
        ...statuses.map((status) => api<List>(`tasks?limit=1&status=${status}`)),
      ]);
      setList(data);
      setCounts(byStatus.map((result) => result.pagination.total));
    } catch (e) {
      handle(e);
    }
  }, [query, handle]);

  useEffect(() => {
    void load();
  }, [load]);

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setError("");
    try {
      await action();
      await load();
    } catch (e) {
      handle(e);
    } finally {
      setBusy(false);
    }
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

  function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const values = Object.fromEntries(new FormData(form)) as Record<string, string>;

    void run(async () => {
      if (editing) {
        await api(`tasks/${editing.id}`, "PATCH", {
          title: values.title,
          description: values.description || null,
          dueDate: values.dueDate || null,
        });
      } else {
        await api("tasks", "POST", {
          title: values.title,
          description: values.description || undefined,
          dueDate: values.dueDate || undefined,
        });
      }
      setModalOpen(false);
      setEditing(null);
    });
  }

  const setFilter = (patch: Partial<typeof query>) =>
    setQuery((current) => ({ ...current, page: 1, ...patch }));

  const total = counts.reduce((sum, count) => sum + count, 0);
  const completed = counts[2] ?? 0;
  const completion = total ? Math.round((completed / total) * 100) : 0;
  const firstName = "there";

  async function logout() {
    try {
      await api("auth/logout", "POST");
    } finally {
      window.location.assign("/login");
    }
  }

  const stats = [
    { label: "All tasks", value: total, note: "Across your workspace", symbol: "▤", tint: "#eaf1f4", color: "#466777" },
    { label: "To do", value: counts[0] ?? 0, note: "Ready when you are", symbol: "◷", tint: "#fff4e4", color: "#c28737" },
    { label: "In progress", value: counts[1] ?? 0, note: "Currently underway", symbol: "↗", tint: "#e7f5f1", color: "#0f9d8a" },
    { label: "Completed", value: completed, note: `${completion}% completion rate`, symbol: "✓", tint: "#edf1ec", color: "#718b78" },
  ];

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Brand />
        <div className="side-label">TASK VIEWS</div>
        <button
          type="button"
          className={`side-link ${query.status === "" ? "active" : ""}`}
          aria-pressed={query.status === ""}
          onClick={() => setFilter({ status: "" })}
        >
          <span className="side-icon">▦</span><span className="side-link-label">All tasks</span>
          <span className="side-count">{total}</span>
        </button>
        {statuses.map((status, index) => (
          <button
            type="button"
            key={status}
            className={`side-link ${query.status === status ? "active" : ""}`}
            aria-pressed={query.status === status}
            onClick={() => setFilter({ status })}
          >
            <span className="side-icon">{status === "TODO" ? "◷" : status === "IN_PROGRESS" ? "↗" : "✓"}</span>
            <span className="side-link-label">{labels[status]}</span>
            <span className="side-count">{counts[index] ?? 0}</span>
          </button>
        ))}
        <div className="sidebar-bottom">
          <span className="sidebar-status-dot" />
          <strong>Your personal workspace</strong>
          Built for steady progress, one task at a time.
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumb">WORKSPACE <span style={{ margin: "0 9px", color: "#b6bfbd" }}>/</span> <strong>{query.status ? labels[query.status as Status] : "ALL TASKS"}</strong></div>
          <div className="top-actions">
            <div className="avatar" title="TaskFlow workspace">TF</div>
            <button className="logout" onClick={() => void logout()}>Sign out ↗</button>
          </div>
        </header>

        <section className="page-heading">
          <div>
            <p className="eyebrow">Your workspace</p>
            <h1>Your work, in rhythm.</h1>
            <p>Plan clearly, protect your focus, and keep meaningful work moving.</p>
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
                <h2>{query.status ? labels[query.status as Status] : "Your tasks"}</h2>
                <p>A clear view of what needs your attention.</p>
              </div>
              <span className="task-count">{list?.pagination.total ?? 0} total</span>
            </div>

            <div className="filters">
              <input className="control" type="search" aria-label="Search tasks" placeholder="⌕  Search tasks..." value={query.search} onChange={(e) => setFilter({ search: e.target.value })} />
              <select className="control" aria-label="Filter by status" value={query.status} onChange={(e) => setFilter({ status: e.target.value })}>
                <option value="">Every status</option>
                {statuses.map((status) => <option key={status} value={status}>{labels[status]}</option>)}
              </select>
              <select className="control" aria-label="Sort tasks" value={query.sortBy} onChange={(e) => setFilter({ sortBy: e.target.value })}>
                <option value="createdAt">Date created</option><option value="dueDate">Due date</option><option value="title">Task name</option>
              </select>
              <select className="control" aria-label="Sort order" value={query.order} onChange={(e) => setFilter({ order: e.target.value })}>
                <option value="desc">Newest first</option><option value="asc">Oldest first</option>
              </select>
            </div>

            {error && <div className="alert" role="alert">{error}</div>}
            {!list ? (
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
                      <p className="task-title">{task.title}</p>
                      {task.description && <p className="task-description">{task.description}</p>}
                      {task.dueDate && <span className="task-due">◷ Due {task.dueDate.slice(0, 10)}</span>}
                    </div>
                    <select
                      className="status-select"
                      aria-label={`Status of ${task.title}`}
                      value={task.status}
                      disabled={busy}
                      onChange={(e) => void run(() => api(`tasks/${task.id}`, "PATCH", { status: e.target.value }))}
                      style={{ borderColor: `${statusColors[task.status]}55` }}
                    >
                      {statuses.map((status) => <option key={status} value={status}>{labels[status]}</option>)}
                    </select>
                    <div className="task-actions">
                      <button className="icon-btn" aria-label={`Edit ${task.title}`} title="Edit task" onClick={() => openEditTask(task)}>✎</button>
                      <button className="icon-btn delete" aria-label={`Delete ${task.title}`} title="Delete task" disabled={busy} onClick={() => window.confirm(`Delete "${task.title}"?`) && void run(() => api(`tasks/${task.id}`, "DELETE"))}>×</button>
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
        <div className="modal-backdrop" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) setModalOpen(false); }}>
          <section className="modal" role="dialog" aria-modal="true" aria-labelledby="task-modal-title">
            <div className="modal-head">
              <div>
                <h2 id="task-modal-title">{editing ? "Edit task" : "Create a task"}</h2>
                <p>Keep it clear. You can always refine it later.</p>
              </div>
              <button className="modal-close" aria-label="Close" onClick={() => setModalOpen(false)}>×</button>
            </div>
            <form key={editing?.id ?? "new"} onSubmit={save}>
              <label className="form-field"><span>Task title</span><input className="control" name="title" placeholder="e.g. Prepare project proposal" required maxLength={200} defaultValue={editing?.title ?? ""} autoFocus /></label>
              <label className="form-field"><span>Description <small style={{ color: "#9aa4a5", fontWeight: 400 }}>(optional)</small></span><textarea className="control" name="description" placeholder="Add a few details to help you get started..." maxLength={2000} defaultValue={editing?.description ?? ""} /></label>
              <label className="form-field"><span>Due date <small style={{ color: "#9aa4a5", fontWeight: 400 }}>(optional)</small></span><input className="control" name="dueDate" type="date" defaultValue={editing?.dueDate?.slice(0, 10) ?? ""} /></label>
              <div className="modal-actions">
                <button type="button" className="secondary-btn" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="primary-btn" disabled={busy}>{busy ? "Saving..." : editing ? "Save changes" : "Create task"}</button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
