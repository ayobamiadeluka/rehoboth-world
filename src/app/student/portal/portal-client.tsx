/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type Payload = Record<string, any>;
const links = [
  ["Profile", "Edit your personal details and profile photo", "/student/portal#profile"],
  ["Notifications", "Course announcements and important updates", "/student/portal#notifications"],
  ["Learning analytics", "Course progress, learning activity and assessment scores", "/student/portal#analytics"],
  ["Certificates", "View certificates and verification codes", "/student/portal#certificates"],
  ["Assignments", "View projects and submit your work", "/student/portal#assignments"],
  ["Subscriptions", "Review your subscription status and expiry", "/student/portal#subscriptions"],
];

export default function PlatformPortal() {
  const [data, setData] = useState<Record<string, Payload>>({});
  const [message, setMessage] = useState("");
  const [profile, setProfile] = useState({ full_name: "", phone: "", bio: "" });
  const [submission, setSubmission] = useState({ assignment_id: "", submission_text: "", submission_url: "" });
  const [review, setReview] = useState({ course_id: "", rating: "5", review: "" });

  async function load(key: string) {
    const response = await fetch(`/api/platform/${key}`, { cache: "no-store" });
    const result = await response.json();
    if (response.ok) setData(old => ({ ...old, [key]: result }));
    else setMessage(result.error || "Could not load information.");
    if (key === "profile" && result.profile) setProfile({ full_name: result.profile.full_name || "", phone: result.profile.phone || "", bio: result.profile.bio || "" });
  }
  useEffect(() => { ["profile","notifications","analytics","certificates","assignments","subscriptions","reviews"].forEach(k => void load(k)); }, []);

  async function send(url: string, body: unknown) {
    setMessage("");
    const response = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const result = await response.json();
    setMessage(response.ok ? "Saved successfully." : result.error || "The request failed.");
    return response.ok;
  }

  const progress = data.analytics?.progress || [];
  const done = progress.filter((x: any) => x.completed_at).length;
  const enrollments = data.analytics?.enrollments || [];
  return <main className="mx-auto max-w-6xl space-y-8 px-5 py-10 text-slate-900">
    <header><p className="text-sm font-semibold uppercase tracking-widest text-purple-700">Rechobothworld · Student centre</p><h1 className="mt-2 text-3xl font-bold">Your learning portal</h1><p className="mt-2 text-slate-600">Manage your profile, learning activity and course work.</p></header>
    {message && <p role="status" className="rounded-lg bg-purple-50 p-3 text-sm text-purple-900">{message}</p>}
    <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{links.map(([title, desc, href]) => <Link key={title} href={href} className="rounded-xl border border-slate-200 p-5 transition hover:border-purple-400 hover:shadow-sm"><h2 className="font-semibold">{title}</h2><p className="mt-1 text-sm text-slate-600">{desc}</p></Link>)}</section>
    <section id="profile" className="scroll-mt-6 rounded-xl border p-6"><h2 className="text-xl font-bold">Student profile</h2><form className="mt-4 grid gap-3 md:max-w-xl" onSubmit={async e => { e.preventDefault(); if (await send("/api/platform/profile", profile)) await load("profile"); }}><label className="grid gap-1 text-sm">Full name<input className="rounded-lg border p-2" value={profile.full_name} onChange={e=>setProfile({...profile,full_name:e.target.value})}/></label><label className="grid gap-1 text-sm">Phone<input className="rounded-lg border p-2" value={profile.phone} onChange={e=>setProfile({...profile,phone:e.target.value})}/></label><label className="grid gap-1 text-sm">About you<textarea className="rounded-lg border p-2" value={profile.bio} onChange={e=>setProfile({...profile,bio:e.target.value})}/></label><button className="w-fit rounded-lg bg-purple-700 px-4 py-2 font-semibold text-white">Save profile</button></form><form className="mt-4 flex flex-wrap items-center gap-3" onSubmit={async e=>{e.preventDefault();const input=(e.currentTarget.elements.namedItem("avatar") as HTMLInputElement);const file=input.files?.[0];if(!file)return;const form=new FormData();form.set("file",file);const r=await fetch("/api/platform/profile-photo",{method:"POST",body:form});const j=await r.json();setMessage(r.ok?"Profile photo uploaded.":j.error||"Upload failed.");}}><label className="text-sm">Profile photo <input name="avatar" required type="file" accept="image/png,image/jpeg,image/webp" className="ml-2 text-sm"/></label><button className="rounded-lg border px-3 py-2 text-sm font-semibold">Upload photo</button></form></section>
    <section id="notifications" className="scroll-mt-6 rounded-xl border p-6"><h2 className="text-xl font-bold">Notifications</h2>{(data.notifications?.items || []).length ? <ul className="mt-3 space-y-3">{data.notifications.items.map((n:any)=><li key={n.id} className="border-b pb-3"><p className="font-semibold">{n.title}</p><p className="text-sm text-slate-600">{n.message}</p><p className="mt-1 text-xs text-slate-400">{new Date(n.created_at).toLocaleString()}</p></li>)}</ul> : <p className="mt-2 text-sm text-slate-500">No notifications yet.</p>}</section>
    <section id="analytics" className="scroll-mt-6 rounded-xl border p-6"><h2 className="text-xl font-bold">Learning analytics</h2><div className="mt-4 grid gap-3 sm:grid-cols-3"><div className="rounded-lg bg-slate-50 p-4"><p className="text-sm text-slate-500">Enrolments</p><p className="text-2xl font-bold">{enrollments.length}</p></div><div className="rounded-lg bg-slate-50 p-4"><p className="text-sm text-slate-500">Completed lessons</p><p className="text-2xl font-bold">{done}</p></div><div className="rounded-lg bg-slate-50 p-4"><p className="text-sm text-slate-500">Assessment attempts</p><p className="text-2xl font-bold">{data.analytics?.attempts?.length || 0}</p></div></div><h3 className="mt-5 font-semibold">Course activity</h3><ul className="mt-2 space-y-2">{enrollments.map((e:any)=><li key={e.id} className="text-sm">{e.courses?.title || "Course"} — {e.status}</li>)}</ul></section>
    <section id="certificates" className="scroll-mt-6 rounded-xl border p-6"><h2 className="text-xl font-bold">Certificates</h2>{(data.certificates?.items || []).map((c:any)=><div key={c.id} className="mt-3 rounded-lg bg-slate-50 p-4"><p className="font-semibold">{c.courses?.title || "Course certificate"}</p><p className="text-sm">Score: {c.final_score}% · Issued: {new Date(c.issued_at).toLocaleDateString()}</p><p className="text-xs text-slate-500">Verification code: {c.verification_code}</p><Link className="text-sm font-semibold text-purple-700" href={`/verify-certificate?code=${encodeURIComponent(c.verification_code)}`}>Verify certificate</Link></div>)}{!data.certificates?.items?.length && <p className="mt-2 text-sm text-slate-500">Certificates issued to you will appear here.</p>}</section>
    <section id="assignments" className="scroll-mt-6 rounded-xl border p-6"><h2 className="text-xl font-bold">Assignments and projects</h2>{(data.assignments?.items || []).map((a:any)=><div key={a.id} className="mt-3 rounded-lg border p-4"><p className="font-semibold">{a.title}</p><p className="whitespace-pre-wrap text-sm text-slate-600">{a.instructions}</p><p className="mt-1 text-xs text-slate-500">Due: {a.due_at ? new Date(a.due_at).toLocaleString() : "No due date"}</p></div>)}<form className="mt-5 grid gap-3 md:max-w-xl" onSubmit={async e=>{e.preventDefault();if(await send("/api/platform/submissions",submission)){setSubmission({assignment_id:"",submission_text:"",submission_url:""});await load("assignments");}}}><h3 className="font-semibold">Submit your work</h3><input required className="rounded-lg border p-2" placeholder="Assignment ID" value={submission.assignment_id} onChange={e=>setSubmission({...submission,assignment_id:e.target.value})}/><textarea className="rounded-lg border p-2" placeholder="Write your submission" value={submission.submission_text} onChange={e=>setSubmission({...submission,submission_text:e.target.value})}/><input className="rounded-lg border p-2" placeholder="Project link (optional)" value={submission.submission_url} onChange={e=>setSubmission({...submission,submission_url:e.target.value})}/><button className="w-fit rounded-lg bg-purple-700 px-4 py-2 text-white">Submit assignment</button></form></section>
    <section id="subscriptions" className="scroll-mt-6 rounded-xl border p-6"><h2 className="text-xl font-bold">Subscriptions</h2>{(data.subscriptions?.items || []).map((s:any)=><div key={s.id} className="mt-3 rounded-lg bg-slate-50 p-4"><p className="font-semibold">{s.subscription_plans?.name || "Subscription"}</p><p className="text-sm">Status: {s.status} · Expires: {s.expires_at ? new Date(s.expires_at).toLocaleDateString() : "Not set"}</p></div>)}{!data.subscriptions?.items?.length && <p className="mt-2 text-sm text-slate-500">No subscription record yet. Payment activation will be connected after the client provides Paystack credentials.</p>}</section>
    <section className="rounded-xl border p-6"><h2 className="text-xl font-bold">Course reviews</h2><form className="mt-3 grid gap-3 md:max-w-xl" onSubmit={async e=>{e.preventDefault();if(await send("/api/platform/reviews",review)){setReview({...review,review:""});await load("reviews");}}}><input required className="rounded-lg border p-2" placeholder="Course ID" value={review.course_id} onChange={e=>setReview({...review,course_id:e.target.value})}/><select className="rounded-lg border p-2" value={review.rating} onChange={e=>setReview({...review,rating:e.target.value})}><option value="5">5 — Excellent</option><option value="4">4 — Good</option><option value="3">3 — Average</option><option value="2">2 — Needs improvement</option><option value="1">1 — Poor</option></select><textarea className="rounded-lg border p-2" placeholder="Your feedback" value={review.review} onChange={e=>setReview({...review,review:e.target.value})}/><button className="w-fit rounded-lg bg-purple-700 px-4 py-2 text-white">Send review</button></form><p className="mt-2 text-xs text-slate-500">Reviews are submitted for moderation before publication.</p></section>
    <p className="text-sm"><Link href="/dashboard" className="font-semibold text-purple-700">← Back to dashboard</Link></p>
  </main>;
}
