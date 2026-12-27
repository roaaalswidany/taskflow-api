"use client";
import Link from "next/link";
import { useState } from "react";
import { api } from "./api";

export default function AuthForm({ mode }: { mode: "login" | "register" }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const isLogin = mode === "login";

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true); setError("");
    try {
      if (!isLogin) await api("auth/register", "POST", body);
      await api("auth/login", "POST", body);
      window.location.assign("/");
    } catch (err) { setError((err as Error).message); setBusy(false); }
  }

  return (
    <main className="mx-auto max-w-sm p-6 pt-24">
      <h1 className="mb-6 text-3xl font-bold text-teal-800">TaskFlow</h1>
      <form onSubmit={submit} className="space-y-4">
        <label className="block">Email<input className="field" name="email" type="email" required /></label>
        <label className="block">Password<input className="field" name="password" type="password" required minLength={isLogin ? 1 : 8} /></label>
        {error && <p role="alert" className="text-red-700">{error}</p>}
        <button className="btn w-full" disabled={busy}>{busy ? "Please wait…" : isLogin ? "Log in" : "Create account"}</button>
      </form>
      <Link className="mt-4 block text-teal-800 underline" href={isLogin ? "/register" : "/login"}>
        {isLogin ? "Create an account" : "I already have an account"}
      </Link>
    </main>
  );
}
