import Link from "next/link";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AdminAnalyticsPage() {
  const { supabase } = await requireAdmin();
  const now = new Date();
  const [studentsCount, coursesCount, publishedCount, enrollmentsCount, progressCount, attemptsCount, submissionsCount, reviewsCount,
    { data: courses }, { data: enrollments }, { data: modules }, { data: lessons }, { data: progress },
    { data: attempts }, { data: assignments }, { data: submissions }, { data: reviews }] = await Promise.all([
      supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "student"),
      supabase.from("courses").select("id", { count: "exact", head: true }),
      supabase.from("courses").select("id", { count: "exact", head: true }).eq("status", "published"),
      supabase.from("enrollments").select("id", { count: "exact", head: true }),
      supabase.from("lesson_progress").select("id", { count: "exact", head: true }).not("completed_at", "is", null),
      supabase.from("assessment_attempts").select("id", { count: "exact", head: true }),
      supabase.from("submissions").select("id", { count: "exact", head: true }),
      supabase.from("course_reviews").select("id", { count: "exact", head: true }),
      supabase.from("courses").select("id,title,status").order("title"),
      supabase.from("enrollments").select("id,course_id,student_id,status,starts_at,expires_at"),
      supabase.from("modules").select("id,course_id"),
      supabase.from("lessons").select("id,module_id"),
      supabase.from("lesson_progress").select("student_id,lesson_id,completed_at"),
      supabase.from("assessment_attempts").select("assessment_id,score"),
      supabase.from("assignments").select("id,course_id"),
      supabase.from("submissions").select("assignment_id,status,score"),
      supabase.from("course_reviews").select("course_id,rating,status"),
    ]);

  const moduleCourse = new Map((modules || []).map((item) => [item.id, item.course_id]));
  const lessonCourse = new Map((lessons || []).map((item) => [item.id, moduleCourse.get(item.module_id)]));
  const assignmentCourse = new Map((assignments || []).map((item) => [item.id, item.course_id]));
  const activeEnrollments = (enrollments || []).filter((item) => item.status === "active" && (!item.starts_at || new Date(item.starts_at) <= now) && (!item.expires_at || new Date(item.expires_at) > now));
  const scoredAttempts = (attempts || []).filter((item) => item.score !== null);
  const overallAverage = scoredAttempts.length ? Math.round(scoredAttempts.reduce((sum, item) => sum + Number(item.score || 0), 0) / scoredAttempts.length) : null;

  const courseRows = (courses || []).map((course) => {
    const allCourseEnrollments = (enrollments || []).filter((item) => item.course_id === course.id);
    const activeCourseEnrollments = activeEnrollments.filter((item) => item.course_id === course.id);
    const activeStudentIds = new Set(activeCourseEnrollments.map((item) => item.student_id));
    const courseLessonIds = (lessons || []).filter((lesson) => lessonCourse.get(lesson.id) === course.id).map((lesson) => lesson.id);
    const courseLessonSet = new Set(courseLessonIds);
    const completedPairs = new Set((progress || []).filter((item) => item.completed_at && activeStudentIds.has(item.student_id) && courseLessonSet.has(item.lesson_id)).map((item) => `${item.student_id}:${item.lesson_id}`));
    const totalPossible = courseLessonIds.length * activeStudentIds.size;
    const courseAssignmentIds = new Set((assignments || []).filter((item) => item.course_id === course.id).map((item) => item.id));
    const courseSubmissions = (submissions || []).filter((item) => courseAssignmentIds.has(item.assignment_id));
    const courseReviews = (reviews || []).filter((item) => item.course_id === course.id && item.status === "published");
    const averageRating = courseReviews.length ? (courseReviews.reduce((sum, item) => sum + Number(item.rating || 0), 0) / courseReviews.length).toFixed(1) : "—";
    const completion = totalPossible ? Math.round((completedPairs.size / totalPossible) * 100) : 0;
    return { ...course, enrolments: allCourseEnrollments.length, active: activeStudentIds.size, lessonCount: courseLessonIds.length, completed: completedPairs.size, completion, submissions: courseSubmissions.length, averageRating, reviewCount: courseReviews.length };
  });

  const metrics = [["Students", studentsCount.count ?? 0], ["Courses", coursesCount.count ?? 0], ["Published courses", publishedCount.count ?? 0], ["Enrolments", enrollmentsCount.count ?? 0], ["Lessons completed", progressCount.count ?? 0], ["Assessment attempts", attemptsCount.count ?? 0], ["Assignment submissions", submissionsCount.count ?? 0], ["Course reviews", reviewsCount.count ?? 0]];

  return (
    <main className="min-h-screen bg-[#fefcff] px-4 py-10 sm:px-8">
      <div className="mx-auto max-w-7xl">
        <Link href="/admin/dashboard" className="text-sm font-bold text-[#8b6aa2]">← Back to administration</Link>
        <header className="mt-5"><p className="text-xs font-black uppercase tracking-widest text-[#8b6aa2]">Rechobothworld / Performance</p><h1 className="mt-2 text-3xl font-black text-[#321039]">Advanced platform analytics</h1><p className="mt-2 text-sm text-gray-500">Activity, learning outcomes, course engagement and feedback.</p></header>
        <section className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{metrics.map(([label, value]) => <article key={String(label)} className="rounded-2xl border border-[#eee7f3] bg-white p-5 shadow-sm"><p className="text-sm font-semibold text-gray-500">{label}</p><p className="mt-2 text-3xl font-black text-[#48144f]">{value}</p></article>)}</section>
        <section className="mt-6 grid gap-4 md:grid-cols-2">
          <article className="rounded-2xl border border-[#eee7f3] bg-white p-6"><p className="text-sm font-semibold text-gray-500">Average recorded assessment score</p><p className="mt-2 text-4xl font-black text-[#48144f]">{overallAverage === null ? "—" : `${overallAverage}%`}</p><p className="mt-2 text-xs text-gray-500">Based on {scoredAttempts.length} attempts with a recorded score.</p></article>
          <article className="rounded-2xl border border-[#eee7f3] bg-white p-6"><p className="text-sm font-semibold text-gray-500">Assignment grading activity</p><p className="mt-2 text-4xl font-black text-[#48144f]">{(submissions || []).filter((item) => item.status === "graded").length}</p><p className="mt-2 text-xs text-gray-500">Graded submissions out of {(submissions || []).length} recorded submissions.</p></article>
        </section>
        <section className="mt-8"><h2 className="text-xl font-black text-[#321039]">Course performance</h2><div className="mt-4 overflow-x-auto rounded-2xl border border-[#eee7f3] bg-white shadow-sm"><table className="w-full min-w-[900px] text-left text-sm"><thead className="bg-[#f7f1f9] text-xs uppercase tracking-wide text-[#624c6a]"><tr><th className="px-5 py-4">Course</th><th className="px-5 py-4">Status</th><th className="px-5 py-4">Enrolments</th><th className="px-5 py-4">Active</th><th className="px-5 py-4">Learner lesson completion</th><th className="px-5 py-4">Submissions</th><th className="px-5 py-4">Rating</th></tr></thead><tbody className="divide-y divide-[#f0eaf3]">{courseRows.map((course) => <tr key={course.id}><td className="px-5 py-4 font-bold text-[#321039]">{course.title}</td><td className="px-5 py-4 capitalize text-gray-600">{course.status}</td><td className="px-5 py-4">{course.enrolments}</td><td className="px-5 py-4">{course.active}</td><td className="px-5 py-4"><p className="font-semibold">{course.completion}%</p><p className="text-xs text-gray-500">{course.completed}/{course.lessonCount * course.active} learner lessons</p><div className="mt-2 h-2 w-32 overflow-hidden rounded-full bg-gray-100"><div className="h-full rounded-full bg-[#8b6aa2]" style={{ width: `${course.completion}%` }} /></div></td><td className="px-5 py-4">{course.submissions}</td><td className="px-5 py-4">{course.averageRating}<span className="ml-1 text-xs text-gray-400">({course.reviewCount})</span></td></tr>)}{!courseRows.length && <tr><td colSpan={7} className="px-5 py-10 text-center text-gray-500">No course data is available yet.</td></tr>}</tbody></table></div></section>
        <p className="mt-4 text-xs leading-5 text-gray-500">Completion is calculated across active enrolled learners and lessons. Payment and subscription revenue analytics are excluded from this update.</p>
      </div>
    </main>
  );
}

// FINAL ANALYTICS PATCH V1