import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

export default function GrowthStrategyPage() {
  return (
    <>
      <SiteHeader />
      <main>
        <section className="bg-[#321039] py-20 text-white">
          <div className="container">
            <p className="eyebrow text-[var(--gold)]">Business growth</p>
            <h1 className="mt-4 max-w-3xl text-4xl font-black sm:text-6xl">Turn business ambition into a clear growth direction.</h1>
            <p className="mt-6 max-w-2xl leading-8 text-white/75">
              Explore strategic thinking around positioning, customer experience, operations and long-term business development.
            </p>
            <Link href="/contact" className="btn-gold mt-8">Discuss your goals</Link>
          </div>
        </section>
        <section className="container grid gap-5 py-16 md:grid-cols-3">
          {[
            ["Understand", "Review your current position, customers and business priorities."],
            ["Plan", "Set clear objectives and identify practical areas for improvement."],
            ["Develop", "Use measurable milestones to review progress and refine your direction."]
          ].map(([title, description]) => (
            <article className="card" key={title}>
              <h2 className="text-xl font-bold text-[var(--purple-dark)]">{title}</h2>
              <p className="mt-3 text-sm leading-7 text-[var(--muted)]">{description}</p>
            </article>
          ))}
        </section>
      </main>
      <SiteFooter />
    </>
  );
}