"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { signInDemo } from "@/lib/local-store";

export default function SignInPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!email.includes("@")) { setMessage("Enter a valid email address."); return; }
    signInDemo(name, email);
    window.location.assign("/");
  }
  return <main className="auth-shell"><section className="auth-card">
    <Link className="brand auth-brand" href="/"><span className="brand-mark">M</span><span>MediMind<span className="brand-ai"> AI</span></span></Link>
    <span className="eyebrow">LOCAL DEMO WORKSPACE</span><h1>Welcome to MediMind AI</h1>
    <p className="auth-intro">Create a temporary demo profile. No password, account server or database is required.</p>
    <form onSubmit={submit}>
      <label>Display name<input autoComplete="name" value={name} onChange={e=>setName(e.target.value)} maxLength={80} placeholder="Demo User" /></label>
      <label>Email address<input type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)} maxLength={254} placeholder="demo@example.com" /></label>
      {message && <p className="auth-message" role="alert">{message}</p>}
      <button className="auth-submit" type="submit">Enter local demo</button>
    </form>
    <p className="auth-footnote">Your demo profile and fictional records stay in this browser&apos;s local storage. They do not sync to other devices.</p>
    <p className="auth-safe">Demo only · Never enter real patient information.</p>
  </section></main>;
}
