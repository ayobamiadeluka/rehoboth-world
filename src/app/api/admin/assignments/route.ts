import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { supabase } = await requireAdmin();

    const { searchParams } = new URL(request.url);
    const courseId = searchParams.get("courseId");

    if (!courseId) {
      return NextResponse.json(
        { error: "Course ID is required." },
        { status: 400 }
      );
    }

    const { data: assignments, error } = await supabase
      .from("assignments")
      .select(
        "id, course_id, module_id, title, instructions, weight, due_at, is_published, created_at"
      )
      .eq("course_id", courseId)
      .order("created_at", { ascending: false });

    if (error) throw error;

    const assignmentIds = (assignments ?? []).map((item) => item.id);

    if (assignmentIds.length === 0) {
      return NextResponse.json({
        items: [],
        submissions: [],
      });
    }

    const { data: submissions, error: submissionError } = await supabase
      .from("submissions")
      .select(
        "id, assignment_id, student_id, submission_url, submission_text, status, score, feedback, submitted_at, reviewed_at"
      )
      .in("assignment_id", assignmentIds)
      .order("submitted_at", { ascending: false });

    if (submissionError) throw submissionError;

    const studentIds = [
      ...new Set((submissions ?? []).map((item) => item.student_id)),
    ];

    let profiles: { id: string; full_name: string | null }[] = [];

    if (studentIds.length > 0) {
      const { data, error: profileError } = await supabase
        .from("profiles")
        .select("id, full_name")
        .in("id", studentIds);

      if (profileError) throw profileError;

      profiles = data ?? [];
    }

    const profileMap = new Map(
      profiles.map((profile) => [profile.id, profile.full_name])
    );

    const enrichedSubmissions = (submissions ?? []).map((submission) => ({
      ...submission,
      student_name:
        profileMap.get(submission.student_id) || "Student",
    }));

    return NextResponse.json({
      items: assignments ?? [],
      submissions: enrichedSubmissions,
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Could not load assignments.";

    return NextResponse.json({ error: message }, { status: 403 });
  }
}