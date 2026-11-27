import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import "./learning.css";

export const dynamic = "force-dynamic";

const money = (kobo: number) =>
  kobo === 0
    ? "Free"
    : new Intl.NumberFormat("en-NG", {
        style: "currency",
        currency: "NGN",
        maximumFractionDigits: 0,
      }).format(kobo / 100);

export default async function CoursesPage() {
  const supabase = await createClient();
  const { data: courses, error } = await supabase
    .from("courses")
    .select("id,title,slug,short_description,thumbnail_url,price_kobo,access_duration_days")
    .eq("status", "published")
    .order("created_at", { ascending: false });

  return (
    <main className="rw-learning">
      <section className="rw-learning-hero">
        <p className="rw-eyebrow">RECHOBOTHWORLD · ACADEMY</p>
        <h1>Explore our courses</h1>
        <p>Build practical skills with guided learning and structured course content.</p>
      </section>

      {error ? (
        <p className="rw-notice rw-error">We could not load courses right now. Please refresh and try again.</p>
      ) : !courses?.length ? (
        <section className="rw-empty">
          <h2>Courses are coming soon</h2>
          <p>Published courses will appear here as soon as they are added by the Rechobothworld team.</p>
        </section>
      ) : (
        <section className="rw-course-grid">
          {courses.map((course) => (
            <article className="rw-course-card" key={course.id}>
              {course.thumbnail_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img className="rw-course-image" src={course.thumbnail_url} alt="" />
              ) : (
                <div className="rw-course-placeholder">RECHOBOTHWORLD</div>
              )}
              <div className="rw-course-body">
                <div className="rw-course-meta">
                  <span>{course.access_duration_days} days access</span>
                  <strong>{money(Number(course.price_kobo))}</strong>
                </div>
                <h2>{course.title}</h2>
                <p>{course.short_description || "Explore the course to see what you will learn."}</p>
                <Link className="rw-primary-link" href={`/courses/${course.slug}`}>
                  View course <span aria-hidden="true">→</span>
                </Link>
              </div>
            </article>
          ))}
        </section>
      )}
    </main>
  );
}