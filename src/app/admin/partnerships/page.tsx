import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import PartnershipsManager from "./PartnershipsManager";

export const dynamic = "force-dynamic";

export default async function AdminPartnershipsPage() {
  await requireAdmin();
  const supabase = await createClient();

  const [{ data: content }, { data: enquiries }] = await Promise.all([
    supabase.from("partnership_content").select("*").eq("id", 1).maybeSingle(),
    supabase.from("partnership_enquiries").select("*").order("created_at", { ascending: false }),
  ]);

  return (
    <main className="min-h-screen bg-[#f8f5fa] px-5 py-10">
      <div className="mx-auto max-w-6xl">
        <a href="/admin/dashboard" className="text-sm font-semibold text-purple-700">← Admin dashboard</a>
        <h1 className="mt-4 text-3xl font-black text-[#321039]">Partnership management</h1>
        <p className="mt-2 text-sm text-gray-600">Manage the public partnership page and review incoming proposals.</p>
        <div className="mt-8">
          <PartnershipsManager initialContent={content} initialEnquiries={enquiries || []} />
        </div>
      </div>
    </main>
  );
}