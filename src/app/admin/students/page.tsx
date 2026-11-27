import Link from "next/link";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

type SearchParams = Promise<{ q?: string }>;

function dateLabel(value: string | null | undefined) {
  if (!value) return "Not set";
  return new Date(value).toLocaleDateString("en-NG", { dateStyle: "medium" });
}

export default async function AdminStudentsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const { supabase } = await requireAdmin();
  const params = await searchParams;
  const term = (params.q || "").trim().slice(0, 100);

  let studentQuery = supabase
    .from("profiles")
    .select("id,full_name,phone,bio,avatar_url,updated_profile_at")
    .eq("role", "student")
    .order("full_name", { ascending: true });

  if (term) {
    studentQuery = studentQuery.or(
      `full_name.ilike.%${term}%,phone.ilike.%${term}%`
    );
  }

  const [
    { data: students, error: studentsError },
    { data: enrollments },
    { data: courses },
    { data: modules },
    { data: lessons },
    { data: progress },
  ] = await Promise.all([
    studentQuery,
    supabase
      .from("enrollments")
      .select("student_id,course_id,status,starts_at,expires_at,created_at"),
    supabase.from("courses").select("id,title"),
    supabase.from("modules").select("id,course_id"),
    supabase.from("lessons").select("id,module_id"),
    supabase
      .from("lesson_progress")
      .select("student_id,lesson_id,completed_at"),
  ]);

  const courseNames = new Map(
    (courses || []).map((course) => [course.id, course.title])
  );
  const moduleCourses = new Map(
    (modules || []).map((module) => [module.id, module.course_id])
  );
  const lessonCourses = new Map(
    (lessons || []).map((lesson) => [
      lesson.id,
      moduleCourses.get(lesson.module_id),
    ])
  );

  const now = Date.now();
  const rows = (students || []).map((student) => {
    const ownEnrollments = (enrollments || []).filter(
      (item) => item.student_id === student.id
    );
    const activeEnrollments = ownEnrollments.filter(
      (item) =>
        item.status === "active" &&
        (!item.starts_at || new Date(item.starts_at).getTime() <= now) &&
        (!item.expires_at || new Date(item.expires_at).getTime() > now)
    );
    const enrolledCourseIds = new Set(
      ownEnrollments.map((item) => item.course_id)
    );
    const lessonIds = (lessons || [])
      .filter((lesson) => enrolledCourseIds.has(lessonCourses.get(lesson.id) || ""))
      .map((lesson) => lesson.id);
    const completedIds = new Set(
      (progress || [])
        .filter(
          (item) =>
            item.student_id === student.id &&
            item.completed_at &&
            lessonIds.includes(item.lesson_id)
        )
        .map((item) => item.lesson_id)
    );

    return {
      ...student,
      ownEnrollments,
      activeEnrollments,
      courseLabels: [...enrolledCourseIds]
        .map((id) => courseNames.get(id))
        .filter((name): name is string => Boolean(name)),
      completed: completedIds.size,
      total: lessonIds.length,
      progressPercent: lessonIds.length
        ? Math.round((completedIds.size / lessonIds.length) * 100)
        : 0,
    };
  });

  return (
    <main className="min-h-screen bg-[#fefcff] px-4 py-10 sm:px-8">
      <div className="mx-auto max-w-7xl">
        <Link href="/admin/dashboard" className="text-sm font-bold text-[#8b6aa2]">
          â† Back to administration
        </Link>
        <header className="mt-5 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-black uppercase tracking-widest text-[#8b6aa2]">
              Rechobothworld / Administration
            </p>
            <h1 className="mt-2 text-3xl font-black text-[#321039]">
              Student management
            </h1>
            <p className="mt-2 text-sm text-gray-500">
              Student records, course enrolments and recorded learning progress.
            </p>
          </div>
          <div className="rounded-2xl border border-[#eee7f3] bg-white px-5 py-3">
            <span className="text-sm text-gray-500">Students shown</span>
            <strong className="ml-3 text-2xl text-[#48144f]">{rows.length}</strong>
          </div>
        </header>

        <form className="mt-7 flex flex-wrap gap-3" method="get">
          <input
            name="q"
            defaultValue={term}
            placeholder="Search by student name or phone"
            className="min-w-0 flex-1 rounded-xl border border-[#e5dce9] bg-white px-4 py-3 text-sm"
          />
          <button className="rounded-xl bg-[#48144f] px-6 py-3 text-sm font-bold text-white">
            Search
          </button>
          {term && (
            <Link
              href="/admin/students"
              className="rounded-xl border border-[#e5dce9] px-5 py-3 text-sm font-bold text-[#48144f]"
            >
              Clear
            </Link>
          )}
        </form>

        {studentsError ? (
          <p className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            Could not load student records: {studentsError.message}
          </p>
        ) : (
          <div className="mt-7 overflow-x-auto rounded-2xl border border-[#eee7f3] bg-white shadow-sm">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-[#f7f1f9] text-xs uppercase tracking-wide text-[#624c6a]">
                <tr>
                  <th className="px-5 py-4">Student</th>
                  <th className="px-5 py-4">Phone</th>
                  <th className="px-5 py-4">Enrolments</th>
                  <th className="px-5 py-4">Active</th>
                  <th className="px-5 py-4">Lesson progress</th>
                  <th className="px-5 py-4">Profile updated</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f0eaf3]">
                {rows.map((student) => (
                  <tr key={student.id} className="align-top">
                    <td className="px-5 py-4">
                      <p className="font-bold text-[#321039]">
                        {student.full_name || "Unnamed student"}
                      </p>
                      <p className="mt-1 text-xs text-gray-400">
                        ID: {student.id.slice(0, 8)}â€¦
                      </p>
                      {student.courseLabels.length > 0 && (
                        <p className="mt-2 max-w-sm text-xs leading-5 text-gray-500">
                          {student.courseLabels.join(" Â· ")}
                        </p>
                      )}
                    </td>
                    <td className="px-5 py-4 text-gray-600">
                      {student.phone || "Not provided"}
                    </td>
                    <td className="px-5 py-4 font-semibold">
                      {student.ownEnrollments.length}
                    </td>
                    <td className="px-5 py-4">
                      <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-bold text-green-700">
                        {student.activeEnrollments.length}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <p className="font-semibold text-[#48144f]">
                        {student.progressPercent}%
                      </p>
                      <p className="mt-1 text-xs text-gray-500">
                        {student.completed} of {student.total} lessons
                      </p>
                      <div className="mt-2 h-2 w-36 overflow-hidden rounded-full bg-gray-100">
                        <div
                          className="h-full rounded-full bg-[#8b6aa2]"
                          style={{ width: `${student.progressPercent}%` }}
                        />
                      </div>
                    </td>
                    <td className="px-5 py-4 text-gray-500">
                      {dateLabel(student.updated_profile_at)}
                    </td>
                  </tr>
                ))}
                {!rows.length && (
                  <tr>
                    <td colSpan={6} className="px-5 py-12 text-center text-gray-500">
                      No student records match this search.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
        <p className="mt-4 text-xs leading-5 text-gray-500">
          This workspace is read-only for student account identity. It does not expose
          passwords or permit changing a student role.
        </p>
      </div>
    </main>
  );
}