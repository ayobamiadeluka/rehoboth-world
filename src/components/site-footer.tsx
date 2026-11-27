import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-20 bg-[var(--purple-dark)] py-12 text-white">
      <div className="container grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <strong className="text-xl">Rechobothworld Limited</strong>
          <p className="mt-3 max-w-xs text-sm leading-6 text-white/70">
            Learning, professional development, business growth and opportunity.
          </p>
        </div>
        <div>
          <h2 className="font-bold text-[var(--gold)]">Explore</h2>
          <div className="mt-4 grid gap-3 text-sm text-white/75">
            <Link href="/about">About us</Link>
            <Link href="/courses">Courses</Link>
            <Link href="/blog">Insights</Link>
            <Link href="/opportunities">Opportunities</Link>
          </div>
        </div>
        <div>
          <h2 className="font-bold text-[var(--gold)]">Our services</h2>
          <div className="mt-4 grid gap-3 text-sm text-white/75">
            <Link href="/consultancy">Consultancy</Link>
            <Link href="/growth-strategy">Growth strategy</Link>
            <Link href="/youtube">YouTube</Link>
            <Link href="/contact">Contact</Link>
          </div>
        </div>
        <div>
          <h2 className="font-bold text-[var(--gold)]">Student area</h2>
          <div className="mt-4 grid gap-3 text-sm text-white/75">
            <Link href="/dashboard">My dashboard</Link>
            <Link href="/courses">Find a course</Link>
            <Link href="/login">Sign in</Link>
            <Link href="/register">Create account</Link>
          </div>
        </div>
      </div>
      <div className="container mt-10 border-t border-white/15 pt-6 text-xs text-white/55">
        © {new Date().getFullYear()} Rechobothworld Limited. All rights reserved.
      </div>
    </footer>
  );
}