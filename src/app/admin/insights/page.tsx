import { requireAdmin } from "@/lib/auth";
import InsightsManager from "./InsightsManager";

export const dynamic = "force-dynamic";

export default async function AdminInsightsPage() {
  await requireAdmin();

  return (
    <main className="min-h-screen bg-[#fefcff] px-4 py-10 sm:px-8">
      <div className="mx-auto max-w-7xl">
        <a
          href="/admin/dashboard"
          className="text-sm font-bold text-[#48144f]"
        >
          ← Admin dashboard
        </a>

        <header className="mb-8 mt-6">
          <p className="text-xs font-black uppercase tracking-widest text-[#8b6aa2]">
            Rechobothworld editorial
          </p>
          <h1 className="mt-2 text-4xl font-black text-[#321039]">
            Insights manager
          </h1>
          <p className="mt-3 max-w-2xl leading-7 text-gray-500">
            Create and publish articles, manage images and control how your
            insights appear to visitors.
          </p>
        </header>

        <InsightsManager />
      </div>
    </main>
  );
}
