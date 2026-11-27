
import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

const features = [
  [
    "Structured learning",
    "Learn through courses organised into modules, lessons and assessments.",
  ],
  [
    "Practical projects",
    "Build a portfolio through milestone assignments and reviewed submissions.",
  ],
  [
    "Recognised achievement",
    "Earn a certificate when your cumulative course score reaches 70%.",
  ],
  [
    "Verified opportunities",
    "Explore administrator-approved opportunities and apply through the platform.",
  ],
];

const insights = [
  {
    category: "BRANDING & IDENTITY",
    title: "Building a brand that people remember",
    description:
      "Discover how brand identity, positioning and consistent communication help businesses stand out.",
    number: "01",
  },
  {
    category: "BUSINESS GROWTH",
    title: "Turning business ideas into growth strategies",
    description:
      "Explore practical approaches to business planning, customer understanding and sustainable growth.",
    number: "02",
  },
  {
    category: "TECHNOLOGY & AI",
    title: "The role of technology in modern business",
    description:
      "Understand how emerging technologies and artificial intelligence are changing the way organisations work.",
    number: "03",
  },
];

const consultancyServices = [
  {
    number: "01",
    title: "Brand Strategy",
    description:
      "Develop a clear brand identity, positioning and communication strategy that helps your business stand out.",
  },
  {
    number: "02",
    title: "Business Growth Strategy",
    description:
      "Identify growth opportunities, strengthen your business direction and build a practical development plan.",
  },
  {
    number: "03",
    title: "Digital Transformation",
    description:
      "Explore digital tools, technology and smarter processes that can improve how your organisation operates.",
  },
  {
    number: "04",
    title: "Marketing & Communications",
    description:
      "Build stronger customer relationships through thoughtful marketing, messaging and communication.",
  },
];

export default function Home() {
  return (
    <>
      <SiteHeader />

      <main>
        {/* HERO */}
        <section className="bg-[radial-gradient(circle_at_80%_20%,#48144f_0%,transparent_35%),linear-gradient(120deg,#321039,#321039)] py-24 text-white">
          <div className="container grid items-center gap-12 md:grid-cols-[1.2fr_.8fr]">
            <div>
              <p className="mb-4 text-sm font-bold uppercase tracking-[.2em] text-[var(--gold)]">
                Rechobothworld Limited
              </p>

              <h1 className="max-w-3xl text-4xl font-black leading-tight sm:text-6xl">
                Learn with purpose. Build with confidence.
              </h1>

              <p className="mt-6 max-w-xl text-lg leading-8 text-white/75">
                Develop practical skills, complete real projects and prepare
                for new opportunities through structured learning.
              </p>

              <div className="mt-8 flex flex-wrap gap-3">
                <Link className="btn-gold" href="/courses">
                  Explore courses
                </Link>

                <Link
                  className="rounded-full border border-white/40 px-5 py-3 font-bold"
                  href="/about"
                >
                  Discover Rechobothworld
                </Link>
              </div>
            </div>

            <div className="rounded-3xl border border-white/15 bg-white/10 p-7 backdrop-blur">
              <div className="mb-5 inline-flex rounded-full bg-[var(--gold)] px-3 py-1 text-xs font-black text-[#321039]">
                LEARN • APPLY • GROW
              </div>

              <div className="space-y-4">
                {[
                  "Expert-led learning materials",
                  "Module tests and examinations",
                  "Milestone projects and portfolios",
                  "Certificates with online verification",
                ].map((item, index) => (
                  <div
                    key={item}
                    className="flex items-center gap-3 rounded-xl bg-white/10 p-4"
                  >
                    <span className="grid h-8 w-8 place-items-center rounded-full bg-[var(--gold)] font-black text-[#321039]">
                      {index + 1}
                    </span>

                    <span className="font-semibold">{item}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* LEARNING FEATURES */}
        <section className="container py-20">
          <div className="max-w-2xl">
            <p className="eyebrow">A practical learning experience</p>

            <h2 className="mt-3 text-3xl font-black text-[var(--purple-dark)] sm:text-4xl">
              More than watching lessons
            </h2>

            <p className="mt-4 leading-7 text-[var(--muted)]">
              A structured platform designed to connect learning with
              practical work, measurable progress and opportunities.
            </p>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {features.map(([title, description]) => (
              <article className="card" key={title}>
                <div className="mb-4 h-2 w-12 rounded-full bg-[var(--gold)]" />

                <h3 className="font-bold text-[var(--purple-dark)]">
                  {title}
                </h3>

                <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
                  {description}
                </p>
              </article>
            ))}
          </div>
        </section>

        {/* INSIGHTS */}
        <section className="bg-[#fefcff] py-20">
          <div className="container">
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
              <div className="max-w-2xl">
                <p className="eyebrow">THE RECHOBOTHWORLD PERSPECTIVE</p>

                <h2 className="mt-3 text-3xl font-black text-[var(--purple-dark)] sm:text-4xl">
                  Insights that inspire better decisions.
                </h2>

                <p className="mt-4 leading-7 text-[var(--muted)]">
                  Explore ideas, knowledge and perspectives on branding,
                  business growth, technology and the changing world of work.
                </p>
              </div>

              <Link
                href="/insights"
                className="inline-flex w-fit items-center gap-2 font-bold text-[var(--purple-dark)] hover:text-purple-600"
              >
                Explore all insights
                <span aria-hidden="true">→</span>
              </Link>
            </div>

            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {insights.map((article) => (
                <article
                  key={article.number}
                  className="group flex flex-col rounded-2xl border border-[#e9e1ef] bg-white p-7 transition duration-300 hover:-translate-y-1 hover:shadow-xl"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black tracking-[.15em] text-[#8a6aa0]">
                      {article.category}
                    </span>

                    <span className="text-3xl font-black text-[#eee6f3]">
                      {article.number}
                    </span>
                  </div>

                  <div className="mb-5 mt-7 h-1 w-12 rounded-full bg-[var(--gold)]" />

                  <h3 className="text-xl font-black leading-snug text-[var(--purple-dark)]">
                    {article.title}
                  </h3>

                  <p className="mt-3 flex-1 text-sm leading-7 text-[var(--muted)]">
                    {article.description}
                  </p>

                  <Link
                    href="/insights"
                    className="mt-7 inline-flex items-center gap-2 text-sm font-bold text-[var(--purple-dark)] group-hover:text-purple-600"
                  >
                    Explore insights
                    <span aria-hidden="true">→</span>
                  </Link>
                </article>
              ))}
            </div>

            <div className="mt-10 rounded-2xl bg-[#321039] p-7 text-white sm:p-10">
              <div className="grid items-center gap-6 md:grid-cols-[1fr_auto]">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[.2em] text-[var(--gold)]">
                    Knowledge creates possibilities
                  </p>

                  <h3 className="mt-3 text-2xl font-black sm:text-3xl">
                    Stay informed. Think differently. Grow strategically.
                  </h3>

                  <p className="mt-3 max-w-2xl leading-7 text-white/65">
                    Discover perspectives and practical ideas that support
                    individuals, entrepreneurs and organisations.
                  </p>
                </div>

                <Link href="/insights" className="btn-gold w-fit">
                  Visit Insights
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* CONSULTANCY */}
        <section className="container py-20">
          <div className="grid items-center gap-12 lg:grid-cols-[.9fr_1.1fr]">
            <div>
              <p className="eyebrow">RECHOBOTHWORLD CONSULTANCY</p>

              <h2 className="mt-3 text-3xl font-black leading-tight text-[var(--purple-dark)] sm:text-5xl">
                Turning business challenges into opportunities for growth.
              </h2>

              <p className="mt-5 leading-8 text-[var(--muted)]">
                Every organisation needs a clear direction. Rechobothworld
                Consultancy focuses on helping businesses strengthen their
                brands, develop growth strategies and make better use of
                digital opportunities.
              </p>

              <p className="mt-4 leading-8 text-[var(--muted)]">
                Whether you are building a new business or looking to move
                an established organisation forward, explore how strategic
                thinking and practical solutions can support your goals.
              </p>

              <Link
                href="/consultancy"
                className="btn-primary mt-8 inline-flex"
              >
                Discover our consultancy
              </Link>
            </div>

            <div className="rounded-3xl bg-[#321039] p-7 text-white sm:p-10">
              <p className="text-xs font-bold uppercase tracking-[.2em] text-[var(--gold)]">
                What we focus on
              </p>

              <div className="mt-7 space-y-0">
                {consultancyServices.map((service) => (
                  <div
                    key={service.number}
                    className="grid grid-cols-[42px_1fr] gap-4 border-b border-white/15 py-6 last:border-0"
                  >
                    <span className="text-sm font-black text-[var(--gold)]">
                      {service.number}
                    </span>

                    <div>
                      <h3 className="font-bold">{service.title}</h3>

                      <p className="mt-2 text-sm leading-6 text-white/65">
                        {service.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <Link
                href="/consultancy"
                className="mt-7 inline-flex items-center gap-2 rounded-full bg-[var(--gold)] px-5 py-3 text-sm font-black text-[#321039] transition hover:opacity-90"
              >
                Discuss your business goals
                <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
        </section>

        {/* FINAL CALL TO ACTION */}
        <section className="container pb-12">
          <div className="rounded-3xl bg-[#eadcf0] p-8 sm:p-12">
            <p className="eyebrow">Start your journey</p>

            <h2 className="mt-3 text-3xl font-black text-[var(--purple-dark)]">
              Ready to develop your next skill?
            </h2>

            <p className="mt-3 max-w-2xl text-[var(--muted)]">
              Explore available programmes and find a learning path that
              supports your goals.
            </p>

            <Link href="/courses" className="btn-primary mt-6 inline-flex">
              Browse courses
            </Link>
          </div>
        </section>
      </main>

      <SiteFooter />
    </>
  );
}

