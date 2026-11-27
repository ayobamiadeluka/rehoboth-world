import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

const topics = [
  ["Brand development", "Understand how a clear brand identity helps a business communicate its value."],
  ["Business strategy", "Explore planning, decision-making and practical approaches to sustainable growth."],
  ["Professional development", "Discover ideas for building skills, improving your work and preparing for opportunities."],
  ["Digital transformation", "Learn how digital tools can support better business processes and customer experiences."]
];

export default function BlogPage() {
  return (
    <>
      <SiteHeader />
      <main className="container min-h-[55vh] py-16">
        <p className="eyebrow">Ideas for progress</p>
        <h1 className="mt-3 text-4xl font-black text-[var(--purple-dark)] sm:text-5xl">Business insights</h1>
        <p className="mt-5 max-w-2xl leading-7 text-[var(--muted)]">
          Explore ideas around branding, consultancy, business development and professional growth.
        </p>
        <div className="mt-10 grid gap-5 sm:grid-cols-2">
          {topics.map(([title, description], index) => (
            <article className="card" key={title}>
              <span className="text-sm font-bold text-[var(--purple)]">INSIGHT 0{index + 1}</span>
              <h2 className="mt-3 text-xl font-bold text-[var(--purple-dark)]">{title}</h2>
              <p className="mt-3 text-sm leading-7 text-[var(--muted)]">{description}</p>
            </article>
          ))}
        </div>
        <p className="mt-8 text-sm text-[var(--muted)]">Published articles can be connected to the Rechobothworld content manager when the editorial workflow is ready.</p>
        <Link href="/contact" className="btn-primary mt-6">Discuss a topic</Link>
      </main>
      <SiteFooter />
    </>
  );
}