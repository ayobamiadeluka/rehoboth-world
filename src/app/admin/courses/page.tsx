import { requireAdmin } from "@/lib/auth";
import CourseManager from "./CourseManager";

export const dynamic = "force-dynamic";

export default async function AdminCoursesPage() {
  const { supabase, profile } = await requireAdmin();

  const { data: courses, error } = await supabase
    .from("courses")
    .select("id,title,slug,short_description,description,thumbnail_url,price_kobo,access_duration_days,status")
    .order("created_at", { ascending: false });

  return (
    <main className="min-h-screen bg-[#fefcff] px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-7xl">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <a href="/admin/dashboard" className="text-sm font-bold text-[#48144f]">← Admin dashboard</a>
            <p className="mt-5 text-xs font-black uppercase tracking-widest text-[#8b6aa2]">Rechobothworld administration</p>
            <h1 className="mt-2 text-4xl font-black text-[#321039]">Course management</h1>
            <p className="mt-2 text-sm text-gray-500">Signed in as {profile?.full_name || "Administrator"}</p>
          </div>
          <form action="/auth/signout" method="post">
            <button className="rounded-xl border border-[#cbb3d3] px-5 py-3 text-sm font-bold text-[#321039]">Sign out</button>
          </form>
        </header>

        {error ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
            Could not load courses: {error.message}
          </div>
        ) : (
          <CourseManager initialCourses={courses ?? []} />
        )}
      </div>
    </main>
  );
}