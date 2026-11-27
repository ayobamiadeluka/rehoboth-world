"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setMessage("");
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) { setMessage(error.message); setBusy(false); return; }
    const { data: claimsData } = await supabase.auth.getClaims();
    const userId = claimsData?.claims?.sub;

    if (!userId) {
      setMessage("Could not verify your account. Please sign in again.");
      setBusy(false);
      return;
    }

    const appMeta = (claimsData?.claims?.app_metadata ?? {}) as Record<string, unknown>;

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", userId)
      .maybeSingle();

    if (profileError) {
      setMessage("Could not verify your account role. Please try again.");
      setBusy(false);
      return;
    }

    if (profile?.role === "admin" && appMeta.role === "admin") {
      window.location.href = "/admin/dashboard";
      return;
    }

    window.location.href = "/dashboard";
  }

  return <main className="auth-shell"><section className="auth-card">
    <div className="brand-mark">R</div><p className="eyebrow">RECHOBOTHWORLD</p>
    <h1>Welcome back</h1><p className="muted">Sign in to continue your learning journey.</p>
    <form onSubmit={submit}>
      <label>Email address<input type="email" required autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} /></label>
      <label>Password<input type="password" required autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} /></label>
      <button disabled={busy}>{busy ? "Signing in..." : "Sign in"}</button>
    </form>
    {message && <p className="notice" role="alert">{message}</p>}
    <p className="muted center">New to Rechobothworld? <Link href="/register">Create an account</Link></p>
    
  </section></main>;
}

