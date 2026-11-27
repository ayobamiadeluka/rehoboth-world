import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

export default function OpportunitiesPage() {
  return (
    <>
      <SiteHeader />
      <main className="container min-h-[55vh] py-16">
        <p className="eyebrow">Take your next step</p>
        <h1 className="mt-3 text-4xl font-black text-[var(--purple-dark)] sm:text-5xl">Opportunities</h1>
        <p className="mt-5 max-w-2xl leading-7 text-[var(--muted)]">
          Discover career, training and development opportunities shared through Rechobothworld.
        </p>
        <section className="card mt-10">
          <h2 className="text-xl font-bold text-[var(--purple-dark)]">Opportunity listings</h2>
          <p className="mt-3 text-sm leading-7 text-[var(--muted)]">
            Approved opportunities will appear here when they are published by the platform administrators.
          </p>
          <Link href="/register" className="btn-primary mt-6">Create a student account</Link>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}