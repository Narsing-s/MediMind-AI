"use client";

import Link from "next/link";
feat/patient-admin-workflows

main
import { FormEvent, useState } from "react";
import { authClient } from "@/lib/auth-client";

export default function SignInPage() {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setBusy(true);
    try {
      const result = mode === "signup"
        ? await authClient.signUp.email({ name: name.trim(), email: email.trim(), password })
        : await authClient.signIn.email({ email: email.trim(), password });
      if (result.error) {
        setMessage(result.error.message ?? "Authentication failed. Please check your details.");
      } else {
        window.location.assign("/");
      }
    } catch {
      setMessage("Unable to connect. Check that the database is configured and try again.");
    } finally {
      setBusy(false);
    }
  }

  return <main className="auth-shell">
    <section className="auth-card">
      <Link className="brand auth-brand" href="/"><span className="brand-mark">M</span><span>MediMind<span className="brand-ai"> AI</span></span></Link>
      <span className="eyebrow">SECURE HOSPITAL WORKSPACE</span>
      <h1>{mode === "signin" ? "Welcome back" : "Create your account"}</h1>
      <p className="auth-intro">Sign in to access your authorized MediMind workspace.</p>
      <div className="auth-tabs">
        <button type="button" className={mode === "signin" ? "selected" : ""} onClick={() => { setMode("signin"); setMessage(""); }}>Sign in</button>
        <button type="button" className={mode === "signup" ? "selected" : ""} onClick={() => { setMode("signup"); setMessage(""); }}>Create account</button>
      </div>
      <form onSubmit={submit}>
        {mode === "signup" && <label>Full name<input autoComplete="name" required minLength={2} maxLength={100} value={name} onChange={e => setName(e.target.value)} /></label>}
        <label>Email address<input type="email" autoComplete="email" required maxLength={254} value={email} onChange={e => setEmail(e.target.value)} /></label>
        <label>Password<input type="password" autoComplete={mode === "signin" ? "current-password" : "new-password"} required minLength={12} maxLength={128} value={password} onChange={e => setPassword(e.target.value)} /><small>At least 12 characters.</small></label>
        {message && <p className="auth-message" role="alert">{message}</p>}
        <button className="auth-submit" type="submit" disabled={busy}>{busy ? "Please wait…" : mode === "signin" ? "Sign in securely" : "Create account"}</button>
      </form>
      <p className="auth-footnote">New accounts have no hospital access until an authorized administrator assigns an active organization membership.</p>
      <p className="auth-safe">Development foundation · Do not enter real patient information.</p>
    </section>
  </main>;
}
