"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function AdminLoginPage() {
  const [email,setEmail]=useState(""); const [password,setPassword]=useState("");
  const [message,setMessage]=useState(""); const [busy,setBusy]=useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault(); setBusy(true); setMessage("");
    const supabase=createClient();
    const {error}=await supabase.auth.signInWithPassword({email,password});
    if(error){setMessage(error.message);setBusy(false);return;}
    const {data:claimsData}=await supabase.auth.getClaims();
    const appMeta=(claimsData?.claims?.app_metadata ?? {}) as Record<string,unknown>;
    const {data:profile}=await supabase.from("profiles").select("role").eq("id",claimsData?.claims?.sub).maybeSingle();
    if(profile?.role!=="admin" || appMeta.role!=="admin"){
      await supabase.auth.signOut(); setMessage("This account does not have administrator access."); setBusy(false); return;
    }
    window.location.href="/admin/dashboard";
  }
  return <main className="auth-shell"><section className="auth-card">
    <div className="brand-mark">R</div><p className="eyebrow">RECHOBOTHWORLD Â· ADMIN</p>
    <h1>Administrator sign in</h1><p className="muted">Restricted access for authorized administrators.</p>
    <form onSubmit={submit}>
      <label>Admin email<input type="email" required value={email} onChange={e=>setEmail(e.target.value)} /></label>
      <label>Password<input type="password" required value={password} onChange={e=>setPassword(e.target.value)} /></label>
      <button disabled={busy}>{busy?"Verifying...":"Sign in as administrator"}</button>
    </form>
    {message&&<p className="notice" role="alert">{message}</p>}
    <p className="center"><Link href="/login">Return to student sign in</Link></p>
  </section></main>;
}
