"use client";
import { useEffect, useId, useRef, useState } from "react";

// Native <dialog>: the browser supplies the focus trap, inert background and focus return.
export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const dialog = ref.current!;
    const opener = document.activeElement as HTMLElement | null;
    dialog.showModal();
    return () => { dialog.close(); opener?.focus(); };
  }, []);
  return (
    <dialog ref={ref} aria-labelledby={id}
      className="m-auto w-[min(32rem,calc(100%-2rem))] rounded-lg bg-white p-5 text-stone-900 backdrop:bg-stone-900/50"
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onKeyDown={(e) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); onClose(); } }}>
      <h2 id={id} className="mb-3 text-lg font-semibold">{title}</h2>
      {children}
    </dialog>
  );
}

export function ConfirmDialog({ title, message, confirmLabel, onConfirm, onCancel }: {
  title: string; message: React.ReactNode; confirmLabel: string;
  onConfirm: () => unknown; onCancel: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const locked = useRef(false);
  async function confirm() {
    if (locked.current) return;
    locked.current = true; setBusy(true);
    try { await onConfirm(); } finally { locked.current = false; setBusy(false); }
  }
  const cancel = () => { if (!locked.current) onCancel(); };
  return (
    <Dialog title={title} onClose={cancel}>
      <p>{message}</p>
      <div className="mt-5 flex justify-end gap-2">
        <button type="button" className="secondary-btn" autoFocus disabled={busy} onClick={cancel}>Cancel</button>
        <button type="button" className="primary-btn" disabled={busy} aria-busy={busy} onClick={confirm}>{busy ? "Working…" : confirmLabel}</button>
      </div>
    </Dialog>
  );
}
