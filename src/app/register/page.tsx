"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function RegisterPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault(); setBusy(true); setMessage("");
    const supabase = createClient();
    const { error } = await supabase.auth.signUp({
      email, password,
      options: {
        data: { full_name: name },
        emailRedirectTo: `${window.location.origin}/auth/confirm`,
      },
    });
    setBusy(false);
    setMessage(error ? error.message : "Account created successfully. You can now sign in.");
  }

  return <main className="auth-shell"><section className="auth-card">
    <div className="brand-mark">R</div><p className="eyebrow">RECHOBOTHWORLD</p>
    <h1>Create your account</h1><p className="muted">Join our learning community.</p>
    <form onSubmit={submit}>
      <label>Full name<input required minLength={2} value={name} onChange={e=>setName(e.target.value)} autoComplete="name" /></label>
      <label>Email address<input type="email" required value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email" /></label>
      <label>Password<input type="password" required minLength={8} value={password} onChange={e=>setPassword(e.target.value)} autoComplete="new-password" /></label>
      <button disabled={busy}>{busy ? "Creating account..." : "Create account"}</button>
    </form>
    {message && <p className="notice" role="status">{message}</p>}
    <p className="muted center">Already registered? <Link href="/login">Sign in</Link></p>
  </section></main>;
}
