
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import ConsultancyManager from "./ConsultancyManager";

export const dynamic = "force-dynamic";

export default async function AdminConsultancyPage() {
  await requireAdmin();

  const supabase = await createClient();

  const { data, error } = await supabase
    .from("consultancy_content")
    .select("*")
    .eq("id", 1)
    .maybeSingle();

  if (error) {
    return (
      <main className="mx-auto max-w-4xl p-8">
        <h1 className="text-2xl font-bold">Consultancy management</h1>
        <p className="mt-4 text-red-600">{error.message}</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f8f5fa] px-5 py-10">
      <div className="mx-auto max-w-5xl">
        <a
          href="/admin/dashboard"
          className="text-sm font-semibold text-purple-700"
        >
          ← Admin dashboard
        </a>

        <h1 className="mt-4 text-3xl font-black text-[#321039]">
          Consultancy management
        </h1>

        <p className="mt-2 text-sm text-gray-600">
          Manage the founder&apos;s story, philosophy, approach and public
          consultancy page.
        </p>

        <div className="mt-8">
          <ConsultancyManager initialContent={data} />
        </div>
      </div>
    </main>
  );
}
