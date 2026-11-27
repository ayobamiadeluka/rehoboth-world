import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { LearningRoomClient } from "./LearningRoomClient";
import "../../learning.css";

export const dynamic = "force-dynamic";

export default async function LearningRoom({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();

  if (!auth.user) redirect(`/login?next=/courses/${slug}/learn`);

  const { data: course } = await supabase
    .from("courses")
    .select("id,title,slug,short_description")
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();

  if (!course) notFound();

  const { data: enrollment } = await supabase
    .from("enrollments")
    .select("id,status,starts_at,expires_at")
    .eq("student_id", auth.user.id)
    .eq("course_id", course.id)
    .eq("status", "active")
    .maybeSingle();

  const accessNow = new Date();
  const accessValid = Boolean(enrollment) &&
    (!enrollment?.starts_at || new Date(enrollment.starts_at) <= accessNow) &&
    (!enrollment?.expires_at || new Date(enrollment.expires_at) > accessNow);
  if (!accessValid) redirect(`/courses/${slug}`);

  // FINAL_LEARNING_ACCESS_PATCH_V1

  const { data: modules } = await supabase
    .from("modules")
    .select("id,title,description,position")
    .eq("course_id", course.id)
    .order("position", { ascending: true });

  const moduleIds = (modules || []).map((item) => item.id);
  const { data: lessons } = moduleIds.length
    ? await supabase
        .from("lessons")
        .select("id,module_id,title,content,youtube_url,resources,position")
        .in("module_id", moduleIds)
        .order("position", { ascending: true })
    : { data: [] };

  const lessonIds = (lessons || []).map((lesson) => lesson.id);
  const { data: progress } = lessonIds.length
    ? await supabase
        .from("lesson_progress")
        .select("lesson_id,completed_at,last_viewed_at")
        .eq("student_id", auth.user.id)
        .in("lesson_id", lessonIds)
    : { data: [] };

  const latestViewed = [...(progress || [])]
    .filter((item) => !!item.last_viewed_at)
    .sort((a, b) => new Date(b.last_viewed_at!).getTime() - new Date(a.last_viewed_at!).getTime())[0];

  const completedIds = new Set((progress || []).filter((item) => !!item.completed_at).map((item) => item.lesson_id));
  const firstIncomplete = (lessons || []).find((lesson) => !completedIds.has(lesson.id));
  const initialLessonId = latestViewed?.lesson_id || firstIncomplete?.id || lessons?.[0]?.id || null;

  return (
    <>
      <SiteHeader />
      <main className="rw-learning">
        <Link href="/dashboard" className="rw-back-link">â† Back to My Learning</Link>
        <LearningRoomClient
          courseTitle={course.title}
          modules={modules || []}
          lessons={lessons || []}
          initialProgress={progress || []}
          initialLessonId={initialLessonId}
        />
      </main>
      <SiteFooter />
    </>
  );
}