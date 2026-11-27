import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import EnrollButton from "./EnrollButton";
import "../learning.css";

export const dynamic = "force-dynamic";

const money = (kobo: number) =>
  kobo === 0
    ? "Free"
    : new Intl.NumberFormat("en-NG", {
        style: "currency",
        currency: "NGN",
        maximumFractionDigits: 0,
      }).format(kobo / 100);

export default async function CourseDetailsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createClient();

  const { data: course, error } = await supabase
    .from("courses")
    .select("id,title,slug,short_description,description,thumbnail_url,price_kobo,access_duration_days,status")
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();

  if (error || !course) notFound();

  const { data: modules } = await supabase
    .from("modules")
    .select("id,title,description,position")
    .eq("course_id", course.id)
    .order("position", { ascending: true });

  return (
    <main className="rw-learning rw-course-detail">
      <Link className="rw-back-link" href="/courses">← Back to courses All courses</Link>
      <section className="rw-detail-hero">
        <div>
          <p className="rw-eyebrow">RECHOBOTHWORLD Â· COURSE</p>
          <h1>{course.title}</h1>
          <p>{course.short_description}</p>
          <div className="rw-detail-facts">
            <strong>{money(Number(course.price_kobo))}</strong>
            <span>{course.access_duration_days} days access</span>
            <span>{modules?.length ?? 0} learning modules</span>
          </div>
          <EnrollButton courseId={course.id} priceKobo={Number(course.price_kobo)} />
        </div>
        {course.thumbnail_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="rw-detail-image" src={course.thumbnail_url} alt="" />
        ) : (
          <div className="rw-detail-art">LEARN Â· GROW Â· BUILD</div>
        )}
      </section>

      <section className="rw-detail-content">
        <div>
          <h2>About this course</h2>
          <p className="rw-course-description">{course.description || course.short_description || "Course information will be updated soon."}</p>
        </div>
        <div>
          <h2>Course curriculum</h2>
          {!modules?.length ? (
            <p className="rw-muted">The curriculum is being prepared.</p>
          ) : (
            <ol className="rw-module-list">
              {modules.map((module, index) => (
                <li key={module.id}>
                  <span className="rw-module-number">{String(index + 1).padStart(2, "0")}</span>
                  <div>
                    <strong>{module.title}</strong>
                    {module.description && <p>{module.description}</p>}
                  </div>
                </li>
              ))}
            </ol>
          )}
        </div>
      </section>
    </main>
  );
}