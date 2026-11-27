
import Image from "next/image";
import Link from "next/link";

const links = [
  ["About", "/about"],
  ["Courses", "/courses"],
  ["Insights", "/blog"],
  ["Consultancy", "/consultancy"],
  ["Growth Strategy", "/growth-strategy"],
  ["Partnerships", "/partnerships"],
  ["YouTube", "/youtube"],
  ["Opportunities", "/opportunities"],
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-[#eee8f3] bg-white/95 backdrop-blur">
      <div className="container flex min-h-20 flex-wrap items-center justify-between gap-4 py-3">
        <Link href="/" className="flex shrink-0 items-center">
         <Image
  src="/rehoboth-world-logo.png"
  alt="Rehoboth World Limited"
  width={933}
  height={347}
  priority
  className="h-10 sm:h-12 w-auto max-w-[min(52vw,220px)] object-contain"
/>
        </Link>

        <nav className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-semibold">
          {links.map(([label, href]) => (
            <Link
              key={href}
              href={href}
              className="transition hover:text-[var(--purple)]"
            >
              {label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            className="rounded-full px-3 py-2 text-sm font-semibold text-[var(--purple)]"
            href="/login"
          >
            Log in
          </Link>

          <Link className="btn-primary text-sm" href="/register">
            Get started
          </Link>
        </div>
      </div>
    </header>
  );
}
