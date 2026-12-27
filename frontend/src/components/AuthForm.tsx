"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "./api";
import { useToast } from "./Toast";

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

export default function AuthForm({ mode }: { mode: "login" | "register" }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const router = useRouter();
  const toast = useToast();
  const isLogin = mode === "login";

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const body = Object.fromEntries(new FormData(form));
    setBusy(true);
    setError("");

    try {
      if (!isLogin) await api("auth/register", "POST", body);
      await api("auth/login", "POST", body);
      toast("success", isLogin ? "Logged in" : "Account created");
      router.replace("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "We couldn't complete your request. Please try again.");
      setBusy(false);
    }
  }

  return (
    <main className="auth-shell">
      <section className="auth-visual">
        <Brand />
        <div className="auth-message">
          <p className="eyebrow">A little more focus. A lot more flow.</p>
          <h1>Make space for work that matters.</h1>
          <p>Bring your tasks into one calm, clear workspace. Know what needs attention, keep your momentum, and make progress visible.</p>
          <div className="auth-art">
            <span className="art-pill">01&nbsp; Plan with clarity</span>
            <span className="art-pill">02&nbsp; Move with purpose</span>
          </div>
        </div>
        <div className="auth-visual-foot">TASKFLOW WORKSPACE&nbsp; · &nbsp;BUILT FOR FOCUS</div>
      </section>

      <section className="auth-content">
        <div className="auth-card">
          <div className="auth-mobile-brand"><Brand /></div>
          <p className="eyebrow">{isLogin ? "Welcome back" : "Get started"}</p>
          <h2>{isLogin ? "Sign in to TaskFlow" : "Create your account"}</h2>
          <p className="auth-intro">
            {isLogin
              ? "Pick up where you left off. Your workspace is ready."
              : "Set up your workspace and bring a little more clarity to your day."}
          </p>

          <form className="auth-form" onSubmit={submit}>
            <label className="form-field">
              <span>Email address</span>
              <input className="control" name="email" type="email" autoComplete="email" placeholder="you@example.com" required />
            </label>
            <label className="form-field">
              <span>Password</span>
              <div className="password-wrap">
                <input
                  className="control"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete={isLogin ? "current-password" : "new-password"}
                  placeholder={isLogin ? "Enter your password" : "At least 8 characters"}
                  required
                  minLength={isLogin ? 1 : 8}
                />
                <button className="password-toggle" type="button" onClick={() => setShowPassword((value) => !value)}>
                  {showPassword ? "HIDE" : "SHOW"}
                </button>
              </div>
            </label>

            {error && <div className="alert" role="alert">{error}</div>}
            <button className="primary-btn auth-submit" disabled={busy}>
              {busy ? "Please wait..." : isLogin ? "Sign in to your workspace  →" : "Create my account  →"}
            </button>
          </form>

          <p className="auth-switch">
            {isLogin ? "New to TaskFlow?" : "Already have an account?"}
            <Link href={isLogin ? "/register" : "/login"}>{isLogin ? "Create an account" : "Sign in"}</Link>
          </p>
          <div className="auth-footnote">A focused space for your next good idea.</div>
        </div>
      </section>
    </main>
  );
}
