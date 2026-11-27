import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

export default function AboutPage() {
  return (
    <>
      <SiteHeader />
      <main>
        <section className="bg-[#321039] py-20 text-white">
          <div className="container">
            <p className="eyebrow text-[var(--gold)]">Who we are</p>
            <h1 className="mt-4 max-w-3xl text-4xl font-black sm:text-6xl">Learning, growth and opportunity under one roof.</h1>
            <p className="mt-6 max-w-2xl leading-8 text-white/75">
              Rechobothworld Limited brings together professional learning, practical development and business growth support.
            </p>
          </div>
        </section>
        <section className="container grid gap-6 py-16 md:grid-cols-3">
          {[
            ["Learning", "Structured programmes designed to help learners develop useful knowledge and practical skills."],
            ["Development", "A learning experience that connects lessons with projects, assessments and progress."],
            ["Growth", "Business-focused insights and consultancy services to support organisations and entrepreneurs."]
          ].map(([title, description]) => (
            <article className="card" key={title}>
              <h2 className="text-xl font-bold text-[var(--purple-dark)]">{title}</h2>
              <p className="mt-3 text-sm leading-7 text-[var(--muted)]">{description}</p>
            </article>
          ))}
        </section>
        <section className="container pb-10">
          <div className="rounded-3xl bg-[#eadcf0] p-8 sm:p-12">
            <h2 className="text-3xl font-black text-[var(--purple-dark)]">Discover what you can achieve.</h2>
            <Link className="btn-primary mt-6" href="/courses">Explore programmes</Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}