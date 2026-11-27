
import Link from "next/link";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

async function moderateReview(formData: FormData) {
  "use server";

  const { supabase } = await requireAdmin();
  const id = String(formData.get("id") || "");
  const status = String(formData.get("status") || "");

  if (!id || !["pending", "published", "hidden"].includes(status)) {
    throw new Error("Invalid review moderation request.");
  }

  const { error } = await supabase
    .from("course_reviews")
    .update({ status })
    .eq("id", id);

  if (error) throw new Error(error.message);

  revalidatePath("/admin/reviews");
}

export default async function AdminReviewsPage() {
  const { supabase } = await requireAdmin();

  const { data: reviews, error } = await supabase
    .from("course_reviews")
    .select(
      "id,course_id,student_id,rating,review,status,created_at,courses(title),profiles(full_name)"
    )
    .order("created_at", { ascending: false })
    .limit(200);

  return (
    <main className="min-h-screen bg-[#fefcff] px-4 py-10 sm:px-8">
      <div className="mx-auto max-w-6xl">
        <Link
          href="/admin/dashboard"
          className="text-sm font-bold text-[#8b6aa2] transition hover:text-[#48144f]"
        >
          ← Back to administration
        </Link>

        <div className="mt-6 border-b border-[#eee7f3] pb-6">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#8b6aa2]">
            Rechobothworld administration
          </p>
          <h1 className="mt-2 text-3xl font-black text-[#321039]">
            Course review moderation
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            Review student feedback before making it visible on course pages.
          </p>
        </div>

        {error ? (
          <p className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error.message}
          </p>
        ) : (
          <div className="mt-7 space-y-4">
            {(reviews || []).map((item) => {
              const course = Array.isArray(item.courses)
                ? item.courses[0]
                : item.courses;

              const student = Array.isArray(item.profiles)
                ? item.profiles[0]
                : item.profiles;

              return (
                <article
                  key={item.id}
                  className="rounded-2xl border border-[#eee7f3] bg-white p-6 shadow-sm transition hover:shadow-md"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="font-black text-[#321039]">
                        {course?.title || "Course"}
                      </h2>
                      <p className="mt-1 text-xs text-gray-500">
                        {student?.full_name || "Student"} ·{" "}
                        {new Date(item.created_at).toLocaleDateString("en-NG")}
                      </p>
                    </div>

                    <span className="rounded-full bg-[#f7f1f9] px-3 py-1 text-xs font-bold capitalize text-[#48144f]">
                      {item.status}
                    </span>
                  </div>

                  <p className="mt-4 text-sm font-bold text-[#8b6aa2]">
                    {item.rating}/5 rating
                  </p>

                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-gray-700">
                    {item.review || "No written comment."}
                  </p>

                  <div className="mt-5 flex flex-wrap gap-2">
                    {(["published", "hidden", "pending"] as const).map(
                      (status) => (
                        <form key={status} action={moderateReview}>
                          <input type="hidden" name="id" value={item.id} />
                          <input type="hidden" name="status" value={status} />
                          <button
                            className="rounded-lg border border-[#e5dce9] px-4 py-2 text-xs font-bold capitalize text-[#48144f] transition hover:bg-[#f7f1f9]"
                          >
                            Mark {status}
                          </button>
                        </form>
                      )
                    )}
                  </div>
                </article>
              );
            })}

            {!reviews?.length && (
              <p className="rounded-xl border border-dashed border-[#d9c9e0] p-10 text-center text-sm text-gray-500">
                No course reviews have been submitted yet.
              </p>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
