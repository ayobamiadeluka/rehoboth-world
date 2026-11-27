import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

export default function ContactPage() {
  return (
    <>
      <SiteHeader />
      <main className="container min-h-[55vh] py-16">
        <p className="eyebrow">Get in touch</p>
        <h1 className="mt-3 text-4xl font-black text-[var(--purple-dark)] sm:text-5xl">Contact Rechobothworld</h1>
        <p className="mt-5 max-w-2xl leading-7 text-[var(--muted)]">
          Have a question about a course, consultancy or business development? Choose the relevant service to get started.
        </p>
        <div className="mt-10 grid gap-5 sm:grid-cols-2">
          <article className="card">
            <h2 className="text-xl font-bold text-[var(--purple-dark)]">Learning enquiries</h2>
            <p className="mt-3 text-sm leading-7 text-[var(--muted)]">Explore courses and create a student account.</p>
            <Link href="/courses" className="btn-primary mt-5">Explore courses</Link>
          </article>
          <article className="card">
            <h2 className="text-xl font-bold text-[var(--purple-dark)]">Business enquiries</h2>
            <p className="mt-3 text-sm leading-7 text-[var(--muted)]">Learn about consultancy and growth strategy services.</p>
            <Link href="/consultancy" className="btn-primary mt-5">View consultancy</Link>
          </article>
        </div>
        <p className="mt-8 text-sm text-[var(--muted)]">Official email, telephone and social contact details can be added once supplied by the Rechobothworld team.</p>
      </main>
      <SiteFooter />
    </>
  );
}