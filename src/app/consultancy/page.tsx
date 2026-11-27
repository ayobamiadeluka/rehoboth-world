
import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { createClient } from "@/lib/supabase/server";
import ConsultancyEnquiryForm from "./ConsultancyEnquiryForm";

export const dynamic = "force-dynamic";

type FocusArea = {
  title?: string;
  description?: string;
  image_url?: string;
};

export default async function ConsultancyPage() {
  const supabase = await createClient();

  const { data } = await supabase
    .from("consultancy_content")
    .select("*")
    .eq("id", 1)
    .maybeSingle();

  const content = data;

  const focusAreas: FocusArea[] = Array.isArray(content?.focus_areas)
    ? content.focus_areas
    : [];

  return (
    <>
      <SiteHeader />

      <main>
        {/* HERO */}
        <section className="relative overflow-hidden bg-[#321039] py-20 text-white">
          {content?.banner_image_url && (
            <div
              className="absolute inset-0 bg-cover bg-center opacity-20"
              style={{
                backgroundImage: `url("${content.banner_image_url}")`,
              }}
            />
          )}

          <div className="container relative">
            <p className="eyebrow text-[var(--gold)]">
              Consultancy
            </p>

            <h1 className="mt-3 max-w-4xl text-4xl font-black sm:text-5xl">
              {content?.headline ||
                "Ideas, strategy and purposeful business growth."}
            </h1>

            <p className="mt-6 max-w-2xl leading-8 text-white/75">
              {content?.introduction ||
                "Discover the thinking, experience and approach behind Rechobothworld consultancy."}
            </p>

            <Link
              href="#enquiry"
              className="btn-gold mt-8 inline-block"
            >
              Make an enquiry
            </Link>
          </div>
        </section>

        {/* FOUNDER */}
        {content?.founder_name && (
          <section className="container grid items-center gap-10 py-16 md:grid-cols-2">
            {content.portrait_url && (
              <div className="overflow-hidden rounded-2xl">
                <img
                  src={content.portrait_url}
                  alt={content.founder_name}
                  className="h-full max-h-[480px] w-full object-cover"
                />
              </div>
            )}

            <div>
              <p className="eyebrow text-[var(--gold)]">
                The person behind the approach
              </p>

              <h2 className="mt-3 text-3xl font-black text-[var(--purple-dark)]">
                {content.founder_name}
              </h2>

              {content.founder_title && (
                <p className="mt-2 font-semibold text-[var(--muted)]">
                  {content.founder_title}
                </p>
              )}

              {content.philosophy && (
                <div className="mt-6 whitespace-pre-line leading-8 text-[var(--muted)]">
                  {content.philosophy}
                </div>
              )}
            </div>
          </section>
        )}

        {/* APPROACH */}
        {content?.approach && (
          <section className="bg-[#f8f5fa] py-16">
            <div className="container">
              <p className="eyebrow text-[var(--gold)]">
                Our approach
              </p>

              <h2 className="mt-3 text-3xl font-black text-[var(--purple-dark)]">
                How we think and work
              </h2>

              <div className="mt-6 max-w-4xl whitespace-pre-line leading-8 text-[var(--muted)]">
                {content.approach}
              </div>
            </div>
          </section>
        )}

        {/* FOCUS AREAS */}
        {focusAreas.length > 0 && (
          <section className="container py-16">
            <p className="eyebrow text-[var(--gold)]">
              Areas of focus
            </p>

            <h2 className="mt-3 text-3xl font-black text-[var(--purple-dark)]">
              Where we can make a difference
            </h2>

            <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {focusAreas.map((area, index) => (
                <article
                  className="card"
                  key={`${area.title}-${index}`}
                >
                  {area.image_url && (
                    <img
                      src={area.image_url}
                      alt={area.title || "Consultancy focus area"}
                      className="mb-5 h-48 w-full rounded-xl object-cover"
                    />
                  )}

                  <h3 className="text-xl font-bold text-[var(--purple-dark)]">
                    {area.title || "Focus area"}
                  </h3>

                  {area.description && (
                    <p className="mt-3 whitespace-pre-line text-sm leading-7 text-[var(--muted)]">
                      {area.description}
                    </p>
                  )}
                </article>
              ))}
            </div>
          </section>
        )}

        {/* VISION */}
        {content?.vision && (
          <section className="bg-[#321039] py-16 text-white">
            <div className="container">
              <p className="eyebrow text-[var(--gold)]">
                Our vision
              </p>

              <h2 className="mt-3 text-3xl font-black">
                A direction worth building towards
              </h2>

              <p className="mt-6 max-w-4xl whitespace-pre-line leading-8 text-white/75">
                {content.vision}
              </p>
            </div>
          </section>
        )}

        {/* ENQUIRY CTA */}
        <section className="container py-16 text-center">
          <h2 className="text-3xl font-black text-[var(--purple-dark)]">
            {content?.cta_heading || "Let's discuss your next step."}
          </h2>

          <p className="mx-auto mt-4 max-w-2xl leading-8 text-[var(--muted)]">
            {content?.cta_text ||
              "Tell us about your organisation, your goals and the challenges you are working to solve."}
          </p>

          <Link
            href="#enquiry"
            className="btn-gold mt-7 inline-block"
          >
            Start a conversation
          </Link>
        </section>

        {/* PUBLIC ENQUIRY FORM */}
        <ConsultancyEnquiryForm />
      </main>

      <SiteFooter />
    </>
  );
}
