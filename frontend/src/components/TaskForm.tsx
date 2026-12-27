"use client";
import { useRef, useState } from "react";
import type { Task } from "./api";

export type TaskValues = { title: string; description: string; dueDate: string };

export function TaskForm({ task, submitLabel, onSubmit, onDirty, onCancel }: {
  task?: Task; submitLabel: string;
  onSubmit: (values: TaskValues) => Promise<void>;
  onDirty?: (dirty: boolean) => void; onCancel?: () => void;
}) {
  const initial = { title: task?.title ?? "", description: task?.description ?? "", dueDate: task?.dueDate?.slice(0, 10) ?? "" };
  const [values, setValues] = useState<TaskValues>(initial);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const locked = useRef(false);

  function change(patch: Partial<TaskValues>) {
    const next = { ...values, ...patch };
    setValues(next); setError("");
    onDirty?.(JSON.stringify(next) !== JSON.stringify(initial));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!values.title.trim()) return setError("Enter a task title.");
    if (locked.current) return;
    locked.current = true; setBusy(true); setError("");
    try {
      await onSubmit({ ...values, title: values.title.trim() });
      if (!task) setValues(initial);
    } catch (err) { setError((err as Error).message); }
    locked.current = false; setBusy(false);
  }

  return (
    <form onSubmit={submit} noValidate className="grid gap-2 sm:grid-cols-2">
      <input className="control" dir="auto" aria-label="Title" placeholder="Task title" maxLength={200} value={values.title} aria-invalid={!!error && !values.title.trim()} onChange={(e) => change({ title: e.target.value })} />
      <input className="control" type="date" aria-label="Due date" value={values.dueDate} onChange={(e) => change({ dueDate: e.target.value })} />
      <textarea className="control sm:col-span-2" dir="auto" aria-label="Description" placeholder="Description" maxLength={2000} value={values.description} onChange={(e) => change({ description: e.target.value })} />
      {error && <p role="alert" className="text-red-700 sm:col-span-2">{error}</p>}
      <div className="flex gap-2 sm:col-span-2">
        <button className="primary-btn" disabled={busy} aria-busy={busy}>{busy ? "Saving…" : submitLabel}</button>
        {onCancel && <button type="button" className="secondary-btn" disabled={busy} onClick={onCancel}>Cancel</button>}
      </div>
    </form>
  );
}
