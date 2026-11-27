import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: authData, error: authError } = await supabase.auth.getUser();

  if (authError || !authData.user) {
    return NextResponse.json({ error: "Please sign in to enrol." }, { status: 401 });
  }

  let body: { courseId?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  if (!body.courseId || typeof body.courseId !== "string") {
    return NextResponse.json({ error: "A valid course is required." }, { status: 400 });
  }

  const { data: course, error: courseError } = await supabase
    .from("courses")
    .select("id,price_kobo,access_duration_days,status")
    .eq("id", body.courseId)
    .eq("status", "published")
    .maybeSingle();

  if (courseError || !course) {
    return NextResponse.json({ error: "Course not found or unavailable." }, { status: 404 });
  }

  if (Number(course.price_kobo) > 0) {
    return NextResponse.json(
      { error: "This course requires payment. Paid enrolment will be available when checkout is enabled." },
      { status: 402 }
    );
  }

  const { data: existing, error: existingError } = await supabase
    .from("enrollments")
    .select("id,status,expires_at")
    .eq("student_id", authData.user.id)
    .eq("course_id", course.id)
    .maybeSingle();

  if (existingError) {
    return NextResponse.json({ error: "Could not check your enrolment. Please try again." }, { status: 500 });
  }

  if (existing?.status === "active" && existing.expires_at && new Date(existing.expires_at) > new Date()) {
    return NextResponse.json({ message: "You are already enrolled. Opening My Learning." });
  }

  const startsAt = new Date();
  const expiresAt = new Date(startsAt.getTime() + Number(course.access_duration_days) * 86400000);

  const { error: insertError } = await supabase.from("enrollments").insert({
    student_id: authData.user.id,
    course_id: course.id,
    status: "active",
    starts_at: startsAt.toISOString(),
    expires_at: expiresAt.toISOString(),
  });

  if (insertError) {
    return NextResponse.json({ error: "Enrolment failed. Please refresh and try again." }, { status: 400 });
  }

  return NextResponse.json({ message: "Enrolment successful. Your course is now in My Learning." });
}