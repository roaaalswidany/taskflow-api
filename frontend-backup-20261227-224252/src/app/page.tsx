"use client";
import { useCallback, useEffect, useState } from "react";
import { api, ApiError, Status, Task } from "@/components/api";

type List = { tasks: Task[]; pagination: { total: number; totalPages: number } };
const labels: Record<Status, string> = { TODO: "To do", IN_PROGRESS: "In progress", DONE: "Done" };
const statuses = Object.keys(labels) as Status[];
const options = statuses.map((s) => <option key={s} value={s}>{labels[s]}</option>);

export default function Dashboard() {
  const [query, setQuery] = useState({ search: "", status: "", sortBy: "createdAt", order: "desc", page: 1 });
  const [list, setList] = useState<List>();
  const [counts, setCounts] = useState([0, 0, 0]);
  const [editing, setEditing] = useState<Task | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const handle = useCallback((e: unknown) => {
    if (e instanceof ApiError && e.status === 401) window.location.assign("/login");
    else setError((e as Error).message);
  }, []);

  const load = useCallback(async () => {
    const params = new URLSearchParams(
      Object.entries(query).filter(([, v]) => v !== "").map(([k, v]) => [k, String(v)]),
    );
    try {
      const [data, ...byStatus] = await Promise.all([
        api<List>(`tasks?${params}`),
        ...statuses.map((s) => api<List>(`tasks?limit=1&status=${s}`)),
      ]);
      setList(data);
      setCounts(byStatus.map((r) => r.pagination.total));
    } catch (e) { handle(e); }
  }, [query, handle]);

  useEffect(() => { void load(); }, [load]);

  async function run(action: () => Promise<unknown>) {
    setBusy(true); setError("");
    try { await action(); await load(); } catch (e) { handle(e); }
    setBusy(false);
  }

  function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = Object.fromEntries(new FormData(form)) as Record<string, string>;
    void run(async () => {
      if (editing)
        await api(`tasks/${editing.id}`, "PATCH", { title: f.title, description: f.description || null, dueDate: f.dueDate || null });
      else
        await api("tasks", "POST", { title: f.title, description: f.description || undefined, dueDate: f.dueDate || undefined });
      setEditing(null); form.reset();
    });
  }

  const set = (patch: Partial<typeof query>) => setQuery((q) => ({ ...q, page: 1, ...patch }));
  const total = counts.reduce((a, b) => a + b, 0);
  const stats = [["Total", total], ...statuses.map((s, i) => [labels[s], counts[i]]), ["Completion", `${total ? Math.round((counts[2]! / total) * 100) : 0}%`]];

  return (
    <main className="mx-auto max-w-3xl space-y-6 p-4">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-teal-800">TaskFlow</h1>
        <button className="ghost" onClick={() => api("auth/logout", "POST").then(() => window.location.assign("/login"))}>Log out</button>
      </header>
      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {stats.map(([k, v]) => <div key={k} className="rounded-lg bg-white p-3 shadow-sm"><dt className="text-sm text-stone-500">{k}</dt><dd className="text-2xl font-semibold">{v}</dd></div>)}
      </dl>
      <form key={editing?.id ?? "new"} onSubmit={save} className="grid gap-2 sm:grid-cols-2">
        <input className="field" name="title" aria-label="Title" placeholder="Task title" required maxLength={200} defaultValue={editing?.title} />
        <input className="field" name="dueDate" type="date" aria-label="Due date" defaultValue={editing?.dueDate?.slice(0, 10)} />
        <textarea className="field sm:col-span-2" name="description" aria-label="Description" placeholder="Description" maxLength={2000} defaultValue={editing?.description ?? ""} />
        <button className="btn" disabled={busy}>{editing ? "Save changes" : "Add task"}</button>
        {editing && <button type="button" className="ghost" onClick={() => setEditing(null)}>Cancel</button>}
      </form>
      <div className="grid gap-2 sm:grid-cols-4">
        <input className="field" type="search" aria-label="Search" placeholder="Search" onChange={(e) => set({ search: e.target.value })} />
        <select className="field" aria-label="Status filter" onChange={(e) => set({ status: e.target.value })}><option value="">All statuses</option>{options}</select>
        <select className="field" aria-label="Sort by" onChange={(e) => set({ sortBy: e.target.value })}><option value="createdAt">Created</option><option value="dueDate">Due date</option><option value="title">Title</option></select>
        <select className="field" aria-label="Order" onChange={(e) => set({ order: e.target.value })}><option value="desc">Descending</option><option value="asc">Ascending</option></select>
      </div>
      {error && <p role="alert" className="text-red-700">{error}</p>}
      {!list ? <p>Loading…</p> : list.tasks.length === 0 ? <p className="text-stone-500">No tasks here yet.</p> : (
        <ul className="space-y-2">
          {list.tasks.map((t) => (
            <li key={t.id} className="flex flex-wrap items-center gap-2 rounded-lg bg-white p-3 shadow-sm">
              <div className="min-w-48 flex-1">
                <p className="font-medium">{t.title}</p>
                <p className="text-sm text-stone-500">{t.description}{t.dueDate && ` · Due ${t.dueDate.slice(0, 10)}`}</p>
              </div>
              <select className="ghost" aria-label={`Status of ${t.title}`} value={t.status} disabled={busy} onChange={(e) => void run(() => api(`tasks/${t.id}`, "PATCH", { status: e.target.value }))}>{options}</select>
              <button className="ghost" onClick={() => setEditing(t)}>Edit</button>
              <button className="ghost text-red-700" disabled={busy} onClick={() => confirm(`Delete "${t.title}"?`) && void run(() => api(`tasks/${t.id}`, "DELETE"))}>Delete</button>
            </li>
          ))}
        </ul>
      )}
      {list && list.pagination.totalPages > 1 && (
        <nav className="flex gap-3">
          <button className="ghost" disabled={query.page <= 1} onClick={() => set({ page: query.page - 1 })}>Previous</button>
          <span>{query.page} / {list.pagination.totalPages}</span>
          <button className="ghost" disabled={query.page >= list.pagination.totalPages} onClick={() => set({ page: query.page + 1 })}>Next</button>
        </nav>
      )}
    </main>
  );
}
