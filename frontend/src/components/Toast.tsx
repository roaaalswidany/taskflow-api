"use client";
import { createContext, useCallback, useContext, useEffect, useState } from "react";

type Kind = "success" | "error" | "info";
type Item = { id: number; kind: Kind; text: string };
const Context = createContext<(kind: Kind, text: string) => void>(() => {});
export const useToast = () => useContext(Context);
const styles: Record<Kind, string> = { success: "border-teal-700", error: "border-red-700", info: "border-stone-500" };
let nextId = 0;

function Toast({ item, remove }: { item: Item; remove: (id: number) => void }) {
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused || item.kind === "error") return; // errors stay until dismissed
    const timer = setTimeout(() => remove(item.id), 5000);
    return () => clearTimeout(timer);
  }, [paused, item, remove]);
  return (
    <div className={`flex items-start gap-3 rounded-lg border-s-4 bg-white p-3 shadow-lg ${styles[item.kind]}`}
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
      <p dir="auto" className="flex-1">{item.text}</p>
      <button type="button" aria-label="Dismiss notification" onClick={() => remove(item.id)}>✕</button>
    </div>
  );
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<Item[]>([]);
  const remove = useCallback((id: number) => setItems((all) => all.filter((t) => t.id !== id)), []);
  const push = useCallback((kind: Kind, text: string) =>
    setItems((all) => [...all.filter((t) => t.text !== text), { id: ++nextId, kind, text }].slice(-4)), []);
  return (
    <Context.Provider value={push}>
      {children}
      <div aria-live="polite" className="fixed inset-x-4 bottom-4 z-50 space-y-2 sm:start-auto sm:w-80">
        {items.map((item) => <Toast key={item.id} item={item} remove={remove} />)}
      </div>
    </Context.Provider>
  );
}
