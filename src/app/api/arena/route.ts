import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const supabase = await createClient();

  const { data: authData, error: authError } = await supabase.auth.getUser();

  if (authError || !authData.user) {
    return NextResponse.json(
      { error: "Please sign in to access this Arena." },
      { status: 401 }
    );
  }

  const lessonId = new URL(request.url).searchParams.get("lessonId");

  if (!lessonId) {
    return NextResponse.json(
      { error: "A lesson ID is required." },
      { status: 400 }
    );
  }

  const { data: lesson, error: lessonError } = await supabase
    .from("lessons")
    .select("id,module_id,modules!inner(course_id)")
    .eq("id", lessonId)
    .maybeSingle();

  if (lessonError || !lesson) {
    return NextResponse.json(
      { error: "Lesson not found." },
      { status: 404 }
    );
  }

  const moduleData = lesson.modules as unknown as {
    course_id: string;
  };

  const now = new Date();

  const { data: enrollment, error: enrollmentError } = await supabase
    .from("enrollments")
    .select("id,starts_at,expires_at,status")
    .eq("student_id", authData.user.id)
    .eq("course_id", moduleData.course_id)
    .eq("status", "active")
    .maybeSingle();

  if (
    enrollmentError ||
    !enrollment ||
    (enrollment.starts_at && new Date(enrollment.starts_at) > now) ||
    (enrollment.expires_at && new Date(enrollment.expires_at) <= now)
  ) {
    return NextResponse.json(
      { error: "Active course enrolment required." },
      { status: 403 }
    );
  }

  // FINAL_ARENA_ACCESS_V2
  const { data: assessment, error: assessmentError } = await supabase
    .from("assessments")
    .select("id,title,pass_mark,published")
    .eq("module_id", lesson.module_id)
    .eq("assessment_type", "quick_test")
    .maybeSingle();

  if (assessmentError) {
    return NextResponse.json(
      { error: "Could not load the lesson Arena." },
      { status: 500 }
    );
  }

  if (!assessment) {
    return NextResponse.json({
      configured: false,
      published: false,
      passed: false,
      questions: [],
    });
  }

  if (!assessment.published) {
    return NextResponse.json({
      configured: true,
      published: false,
      passed: false,
      title: assessment.title,
      questions: [],
    });
  }

  const [
    { data: questions, error: questionError },
    { data: attempts, error: attemptsError },
    { data: progress, error: progressError },
  ] = await Promise.all([
    supabase
      .from("questions")
      .select("id,question_text,options,position")
      .eq("assessment_id", assessment.id)
      .order("position", { ascending: true }),

    supabase
      .from("assessment_attempts")
      .select("score,submitted_at,started_at,status")
      .eq("assessment_id", assessment.id)
      .eq("student_id", authData.user.id)
      .order("started_at", { ascending: false }),

    supabase
      .from("lesson_progress")
      .select("completed_at")
      .eq("lesson_id", lessonId)
      .eq("student_id", authData.user.id)
      .maybeSingle(),
  ]);

  if (questionError || attemptsError || progressError) {
    return NextResponse.json(
      { error: "Could not load Arena questions or attempts." },
      { status: 500 }
    );
  }

  return NextResponse.json({
    configured: true,
    published: true,
    assessmentId: assessment.id,
    title: assessment.title,
    passMark: Number(assessment.pass_mark ?? 0),
    passed: Boolean(progress?.completed_at),
    attempts: attempts || [],
    questions: (questions || []).map((question) => ({
      id: question.id,
      prompt: question.question_text,
      options: question.options,
      position: question.position,
    })),
  });
}
