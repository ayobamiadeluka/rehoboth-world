import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

export default function YouTubePage() {
  return (
    <>
      <SiteHeader />
      <main className="container min-h-[55vh] py-16">
        <p className="eyebrow">Watch and learn</p>
        <h1 className="mt-3 text-4xl font-black text-[var(--purple-dark)] sm:text-5xl">Rechobothworld on YouTube</h1>
        <p className="mt-5 max-w-2xl leading-7 text-[var(--muted)]">
          Video lessons, business discussions, educational content and practical insights can be brought together here.
        </p>
        <section className="card mt-10">
          <h2 className="text-xl font-bold text-[var(--purple-dark)]">Video library</h2>
          <p className="mt-3 text-sm leading-7 text-[var(--muted)]">
            The video library is ready for your official YouTube channel and video links to be connected.
          </p>
          <p className="mt-4 text-sm text-[var(--muted)]">The channel address has not yet been configured.</p>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}