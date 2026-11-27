import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { createClient } from "@/lib/supabase/server";
import ProposalForm from "./ProposalForm";

export const dynamic = "force-dynamic";

export default async function PartnershipsPage() {
  const supabase = await createClient();

  const { data } = await supabase
    .from("partnership_content")
    .select("*")
    .eq("id", 1)
    .maybeSingle();

  const types: string[] = Array.isArray(data?.partnership_types)
    ? data.partnership_types
        .map((item: unknown) =>
          typeof item === "string"
            ? item
            : typeof item === "object" && item !== null && "title" in item
              ? String((item as { title: unknown }).title)
              : ""
        )
        .filter(Boolean)
    : [];

  return (
    <>
      <SiteHeader />
      <main className="min-h-screen bg-[#fbf9fc]">
        <section className="relative overflow-hidden bg-[#321039] text-white">
          {data?.banner_image_url && (
            <div className="absolute inset-0">
              <img src={data.banner_image_url} alt="" className="h-full w-full object-cover opacity-25" />
            </div>
          )}
          <div className="relative mx-auto max-w-6xl px-5 py-24 md:py-32">
            {data?.logo_image_url && (
              <img src={data.logo_image_url} alt="Partnership identity" className="mb-8 max-h-20 max-w-48 object-contain" />
            )}
            <p className="text-sm font-bold uppercase tracking-[0.25em] text-[#e6c36a]">Partnerships</p>
            <h1 className="mt-5 max-w-4xl text-4xl font-black leading-tight md:text-6xl">
              {data?.headline || "Building meaningful partnerships"}
            </h1>
            <p className="mt-6 max-w-3xl text-lg leading-8 text-purple-100">
              {data?.introduction || "We welcome thoughtful collaborations that create opportunities, strengthen capabilities and deliver meaningful value."}
            </p>
          </div>
        </section>

        <section className="mx-auto grid max-w-6xl gap-12 px-5 py-16 md:grid-cols-2">
          <div className="space-y-10">
            <div>
              <p className="text-sm font-bold uppercase tracking-widest text-purple-700">Shared direction</p>
              <h2 className="mt-3 text-3xl font-black text-[#321039]">Our collaboration vision</h2>
              <p className="mt-4 whitespace-pre-line leading-8 text-gray-600">
                {data?.collaboration_vision || "We believe strong partnerships begin with shared purpose, trust and a clear understanding of the value each party brings."}
              </p>
            </div>
            <div>
              <p className="text-sm font-bold uppercase tracking-widest text-purple-700">How we work</p>
              <h2 className="mt-3 text-3xl font-black text-[#321039]">Our approach</h2>
              <p className="mt-4 whitespace-pre-line leading-8 text-gray-600">
                {data?.collaboration_approach || "Every proposal is considered on its merits. We look for practical alignment, clear responsibilities and opportunities for sustainable collaboration."}
              </p>
            </div>
            {types.length > 0 && (
              <div>
                <h2 className="text-2xl font-black text-[#321039]">Areas of collaboration</h2>
                <div className="mt-5 flex flex-wrap gap-3">
                  {types.map((type) => (
                    <span key={type} className="rounded-full border border-purple-200 bg-white px-4 py-2 text-sm font-semibold text-purple-900">{type}</span>
                  ))}
                </div>
              </div>
            )}
            <div className="rounded-2xl border border-[#eadbb1] bg-[#fffaf0] p-6">
              <h3 className="text-xl font-black text-[#321039]">
                {data?.cta_heading || "Have an idea worth exploring?"}
              </h3>
              <p className="mt-2 leading-7 text-gray-600">
                {data?.cta_text || "Share your proposal with us. Our team will review the details and get back to you."}
              </p>
            </div>
          </div>

          <div id="proposal">
            <ProposalForm partnershipTypes={types} />
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}