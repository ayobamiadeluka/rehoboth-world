import Link from "next/link";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

async function submitReview(formData: FormData) {
  "use server";
  const { supabase, claims } = await requireUser();
  const studentId = claims.sub as string;
  const courseId = String(formData.get("course_id") || "");
  const rating = Number(formData.get("rating"));
  const review = String(formData.get("review") || "").trim();

  if (!courseId || !Number.isInteger(rating) || rating < 1 || rating > 5 || review.length > 3000) {
    throw new Error("Choose a course, select a rating from 1 to 5, and keep feedback under 3,000 characters.");
  }

  const now = new Date().toISOString();
  const { data: enrollment } = await supabase
    .from("enrollments")
    .select("id")
    .eq("student_id", studentId)
    .eq("course_id", courseId)
    .eq("status", "active")
    .lte("starts_at", now)
    .or(`expires_at.is.null,expires_at.gt.${now}`)
    .maybeSingle();

  if (!enrollment) throw new Error("An active course enrolment is required to submit a review.");

  const { error } = await supabase.from("course_reviews").upsert(
    {
      course_id: courseId,
      student_id: studentId,
      rating,
      review,
      status: "pending",
    },
    { onConflict: "course_id,student_id" }
  );
  if (error) throw new Error(error.message);

  revalidatePath("/student/reviews");
  revalidatePath("/admin/reviews");
  redirect("/student/reviews?submitted=1");
}

export default async function StudentReviewsPage({
  searchParams,
}: {
  searchParams: Promise<{ submitted?: string }>;
}) {
  const { supabase, claims } = await requireUser();
  const studentId = claims.sub as string;
  const now = new Date().toISOString();

  const [
    { data: enrollments },
    { data: existingReviews },
  ] = await Promise.all([
    supabase
      .from("enrollments")
      .select("course_id,courses(id,title)")
      .eq("student_id", studentId)
      .eq("status", "active")
      .lte("starts_at", now)
      .or(`expires_at.is.null,expires_at.gt.${now}`),
    supabase
      .from("course_reviews")
      .select("id,course_id,rating,review,status,created_at")
      .eq("student_id", studentId),
  ]);

  const params = await searchParams;
  const reviewByCourse = new Map((existingReviews || []).map((item) => [item.course_id, item]));
  const courseRows = (enrollments || []).flatMap((item) => {
    const course = Array.isArray(item.courses) ? item.courses[0] : item.courses;
    return course ? [{ ...course, existing: reviewByCourse.get(item.course_id) }] : [];
  });

  return (
    <main className="min-h-screen bg-[#fefcff] px-4 py-10 sm:px-8">
      <div className="mx-auto max-w-4xl">
        <Link href="/dashboard" className="text-sm font-bold text-[#8b6aa2]">
          â† Back to student dashboard
        </Link>
        <h1 className="mt-5 text-3xl font-black text-[#321039]">Course reviews</h1>
        <p className="mt-2 text-sm text-gray-500">
          Share constructive feedback about courses you are currently enrolled in.
          Reviews are checked by the team before publication.
        </p>

        {params.submitted === "1" && (
          <p role="status" className="mt-5 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800">
            Your review was submitted for moderation.
          </p>
        )}

        <div className="mt-7 space-y-5">
          {courseRows.map((course) => (
            <article key={course.id} className="rounded-2xl border border-[#eee7f3] bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-black text-[#321039]">{course.title}</h2>
                {course.existing && (
                  <span className="rounded-full bg-[#f7f1f9] px-3 py-1 text-xs font-bold capitalize text-[#48144f]">
                    {course.existing.status}
                  </span>
                )}
              </div>
              {course.existing ? (
                <div className="mt-3 text-sm text-gray-600">
                  <p>Your rating: {course.existing.rating}/5</p>
                  <p className="mt-1 whitespace-pre-wrap">{course.existing.review || "No written comment."}</p>
                  <p className="mt-2 text-xs text-gray-400">
                    You can submit this form again to update your review. It will return to moderation.
                  </p>
                </div>
              ) : null}
              <form action={submitReview} className="mt-5 grid gap-4">
                <input type="hidden" name="course_id" value={course.id} />
                <label className="grid gap-2 text-sm font-bold text-[#321039]">
                  Rating
                  <select
                    name="rating"
                    required
                    defaultValue={String(course.existing?.rating || 5)}
                    className="rounded-xl border border-[#e5dce9] bg-white p-3 font-normal"
                  >
                    <option value="5">5 - Excellent</option>
                    <option value="4">4 - Very good</option>
                    <option value="3">3 - Good</option>
                    <option value="2">2 - Needs improvement</option>
                    <option value="1">1 - Poor</option>
                  </select>
                </label>
                <label className="grid gap-2 text-sm font-bold text-[#321039]">
                  Your feedback
                  <textarea
                    name="review"
                    rows={4}
                    maxLength={3000}
                    defaultValue={course.existing?.review || ""}
                    placeholder="What was useful? What could be improved?"
                    className="rounded-xl border border-[#e5dce9] p-3 font-normal"
                  />
                </label>
                <button className="w-fit rounded-xl bg-[#48144f] px-5 py-3 text-sm font-bold text-white">
                  {course.existing ? "Update review" : "Submit review"}
                </button>
              </form>
            </article>
          ))}
          {!courseRows.length && (
            <p className="rounded-xl border border-dashed border-[#d9c9e0] p-10 text-center text-sm text-gray-500">
              You need an active course enrolment before you can submit a review.
            </p>
          )}
        </div>
      </div>
    </main>
  );
}