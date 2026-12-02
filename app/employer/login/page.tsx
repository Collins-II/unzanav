"use client";

import Link from "next/link";
import { signIn } from "next-auth/react";
import { useState } from "react";

export default function EmployerLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [working, setWorking] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setWorking(true); setError("");
    try {
      const result = await signIn("employer", { email, password, redirect: false });
      if (!result?.ok) throw new Error("Unable to sign in. Check your credentials or contact an administrator.");
      window.location.assign("/employer");
    } catch (error) {
      setError(error instanceof Error ? error.message : "Sign-in is unavailable.");
    } finally { setWorking(false); }
  }

  return <main className="login-page"><div className="login-card">
    <h1 className="text-2xl font-bold">Employer sign in</h1>
    <p>Use the account provided by the campus administrator.</p>
    <form className="space-y-4" onSubmit={submit}>
      <label className="block">Email<input className="ui-input" type="email" autoComplete="username" required value={email} onChange={event => setEmail(event.target.value)} /></label>
      <label className="block">Password<input className="ui-input" type="password" autoComplete="current-password" required value={password} onChange={event => setPassword(event.target.value)} /></label>
      {error && <p role="alert" className="form-error">{error}</p>}
      <button className="primary-button" disabled={working}>{working ? "Signing in..." : "Sign in"}</button>
    </form>
    <Link href="/login">Student sign in</Link>
  </div></main>;
}
