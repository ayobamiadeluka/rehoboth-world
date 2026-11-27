import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

type Claims = Record<string, unknown> & { sub?: string; app_metadata?: Record<string, unknown> };

async function context() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const claims = data?.claims as Claims | undefined;
  if (error || !claims?.sub) return { response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  const { data: profile } = await supabase.from("profiles").select("id,role,full_name,phone,bio,avatar_url").eq("id", claims.sub).maybeSingle();
  const isAdmin = profile?.role === "admin" && claims.app_metadata?.role === "admin";
  return { supabase, userId: claims.sub, profile, isAdmin };
}

function fail(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ resource: string }> }) {
  const ctx = await context();
  if ("response" in ctx) return ctx.response;
  const { supabase, userId, profile, isAdmin } = ctx;
  const { resource } = await params;
  const url = new URL(request.url);

  if (resource === "profile") {
    let avatarPreviewUrl: string | null = null;
    if (profile?.avatar_url) {
      const { data } = await supabase.storage
        .from("profile-avatars")
        .createSignedUrl(profile.avatar_url, 60 * 60 * 24 * 7);
      avatarPreviewUrl = data?.signedUrl ?? null;
    }
    return NextResponse.json(
      { profile, avatar_preview_url: avatarPreviewUrl },
      { headers: { "Cache-Control": "no-store" } }
    );
  }
  if (resource === "notifications") {
    const { data, error } = await supabase.from("notifications").select("*").or(`recipient_id.is.null,recipient_id.eq.${userId}`).order("created_at", { ascending: false }).limit(100);
    if (error) return fail(error.message, 400);
    return NextResponse.json({ items: data ?? [] });
  }
  if (resource === "analytics") {
    const [{ data: enrollments }, { data: progress }, { data: attempts }] = await Promise.all([
      supabase.from("enrollments").select("id,course_id,status,starts_at,expires_at,courses(title,slug)").eq("student_id", userId),
      supabase.from("lesson_progress").select("lesson_id,completed_at,last_viewed_at").eq("student_id", userId),
      supabase.from("assessment_attempts").select("id,assessment_id,score,submitted_at").eq("student_id", userId).order("submitted_at", { ascending: false }).limit(100)
    ]);
    return NextResponse.json({ enrollments: enrollments ?? [], progress: progress ?? [], attempts: attempts ?? [] });
  }
  if (resource === "certificates") {
    const { data, error } = await supabase.from("certificates").select("id,course_id,verification_code,final_score,issued_at,certificate_url,courses(title)").eq("student_id", userId).order("issued_at", { ascending: false });
    if (error) return fail(error.message);
    return NextResponse.json({ items: data ?? [] });
  }
  if (resource === "subscriptions") {
    const { data, error } = await supabase.from("subscriptions").select("id,status,starts_at,expires_at,subscription_plans(name,description,duration_days,price_kobo)").eq("student_id", userId).order("created_at", { ascending: false });
    if (error) return fail(error.message);
    return NextResponse.json({ items: data ?? [] });
  }
  if (resource === "assignments") {
    const now = new Date().toISOString();
    const { data: enrollments } = await supabase.from("enrollments").select("course_id").eq("student_id", userId).eq("status", "active").lte("starts_at", now).gt("expires_at", now);
    const ids = (enrollments ?? []).map((x: { course_id: string }) => x.course_id);
    if (!ids.length) return NextResponse.json({ items: [], submissions: [] });
    const [{ data: items, error }, { data: submissions }] = await Promise.all([
      supabase.from("assignments").select("id,course_id,module_id,title,instructions,weight,due_at,courses(title)").in("course_id", ids).eq("is_published", true).order("created_at", { ascending: false }),
      supabase.from("submissions").select("id,assignment_id,status,score,feedback,submitted_at").eq("student_id", userId)
    ]);
    if (error) return fail(error.message);
    return NextResponse.json({ items: items ?? [], submissions: submissions ?? [] });
  }
  if (resource === "reviews") {
    let query = supabase.from("course_reviews").select("id,course_id,student_id,rating,review,status,created_at,courses(title)").order("created_at", { ascending: false });
    if (!isAdmin) query = query.eq("student_id", userId);
    const { data, error } = await query;
    if (error) return fail(error.message);
    return NextResponse.json({ items: data ?? [] });
  }
  if (resource === "resources") {
    const lessonId = url.searchParams.get("lessonId");
    if (!lessonId) return fail("lessonId is required");
    const { data: lesson, error } = await supabase.from("lessons").select("id,module_id,resources,modules!inner(course_id)").eq("id", lessonId).maybeSingle();
    if (error || !lesson) return fail("Lesson not found", 404);
    const moduleData = lesson.modules as unknown as { course_id: string };
    const { data: enrollment } = await supabase.from("enrollments").select("id").eq("student_id", userId).eq("course_id", moduleData.course_id).eq("status", "active").lte("starts_at", new Date().toISOString()).or(`expires_at.is.null,expires_at.gt.${new Date().toISOString()}`).maybeSingle();
    if (!enrollment && !isAdmin) return fail("Active course enrolment required", 403);
    const resources = Array.isArray(lesson.resources) ? lesson.resources as Array<{ path?: string; title?: string; name?: string }> : [];
    const signed = await Promise.all(resources.filter(x => x.path).map(async x => {
      const { data } = await supabase.storage.from("course-resources").createSignedUrl(x.path!, 60 * 15);
      return { title: x.title ?? x.name ?? "Learning resource", url: data?.signedUrl ?? null };
    }));
    return NextResponse.json({ items: signed });
  }
  if (resource === "admin") {
    if (!isAdmin) return fail("Admin access required", 403);
    const [students, courses, enrollments, payments] = await Promise.all([
      supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "student"),
      supabase.from("courses").select("id", { count: "exact", head: true }),
      supabase.from("enrollments").select("id", { count: "exact", head: true }),
      supabase.from("payments").select("amount_kobo").eq("status", "success")
    ]);
    const revenue = (payments.data ?? []).reduce((sum: number, p: { amount_kobo: number }) => sum + Number(p.amount_kobo || 0), 0);
    return NextResponse.json({ students: students.count ?? 0, courses: courses.count ?? 0, enrollments: enrollments.count ?? 0, revenueKobo: revenue, successfulPayments: payments.data?.length ?? 0 });
  }
  return fail("Unknown resource", 404);
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ resource: string }> }) {
  const ctx = await context();
  if ("response" in ctx) return ctx.response;
  const { supabase, userId, profile, isAdmin } = ctx;
  const { resource } = await params;

  if (resource === "profile-photo") {
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return fail("Choose an image file.");
    if (file.size === 0 || file.size > 5 * 1024 * 1024) return fail("Profile images must be 5 MB or smaller.");
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) return fail("Use a JPG, PNG or WebP image.");

    const path = `${userId}/${crypto.randomUUID()}`;
    const { error: uploadError } = await supabase.storage
      .from("profile-avatars")
      .upload(path, file, { contentType: file.type, upsert: false });

    if (uploadError) return fail(uploadError.message);

    const { error: updateError } = await supabase
      .from("profiles")
      .update({ avatar_url: path })
      .eq("id", userId);

    if (updateError) {
      await supabase.storage.from("profile-avatars").remove([path]);
      return fail(updateError.message);
    }

    const previousPath = typeof profile?.avatar_url === "string" ? profile.avatar_url : "";
    if (previousPath && previousPath.startsWith(`${userId}/`) && previousPath !== path) {
      await supabase.storage.from("profile-avatars").remove([previousPath]);
    }

    const { data: signed } = await supabase.storage
      .from("profile-avatars")
      .createSignedUrl(path, 60 * 60 * 24 * 7);

    return NextResponse.json(
      { avatar_url: path, preview_url: signed?.signedUrl ?? null },
      { headers: { "Cache-Control": "no-store" } }
    );
  }
  if (resource === "profile") {
    const body = await request.json();

    const update: Record<string, string | null> = {};

    if (typeof body.full_name === "string") {
      const value = body.full_name.trim();
      if (!value || value.length > 120) {
        return fail("Full name is required and must be 120 characters or fewer.");
      }
      update.full_name = value;
    }

    if (typeof body.phone === "string") {
      const value = body.phone.trim();
      if (value.length > 40) {
        return fail("Phone number must be 40 characters or fewer.");
      }
      update.phone = value || null;
    }

    if (typeof body.bio === "string") {
      const value = body.bio.trim();
      if (value.length > 1000) {
        return fail("Bio must be 1,000 characters or fewer.");
      }
      update.bio = value || null;
    }

    if (Object.keys(update).length === 0) {
      return fail("There are no valid profile changes to save.");
    }

    const { data, error } = await supabase
      .from("profiles")
      .update(update)
      .eq("id", userId)
      .select("id,full_name,phone,bio,avatar_url")
      .single();

    if (error) return fail(error.message);

    return NextResponse.json({ profile: data });
  }
  if (resource === "notifications") {
    if (!isAdmin) return fail("Admin access required", 403);
    const body = await request.json();
    if (!body.title || !body.message) return fail("Title and message are required");
    const { data, error } = await supabase.from("notifications").insert({
      recipient_id: body.recipient_id || null,
      title: String(body.title).slice(0, 160),
      message: String(body.message).slice(0, 5000),
      notification_type: "announcement",
      course_id: body.course_id || null
    }).select().single();
    if (error) return fail(error.message);
    return NextResponse.json({ item: data }, { status: 201 });
  }
  if (resource === "resources") {
    if (!isAdmin) return fail("Admin access required", 403);
    const form = await request.formData();
    const courseId = String(form.get("courseId") || "");
    const lessonId = String(form.get("lessonId") || "");
    const file = form.get("file");
    if (!courseId || !lessonId || !(file instanceof File)) return fail("Course, lesson and file are required");
    if (file.size > 50 * 1024 * 1024) return fail("File must be 50 MB or smaller");
    const allowed = ["application/pdf","application/msword","application/vnd.openxmlformats-officedocument.wordprocessingml.document","application/vnd.ms-powerpoint","application/vnd.openxmlformats-officedocument.presentationml.presentation","image/jpeg","image/png","image/webp","text/plain","application/zip"];
    if (!allowed.includes(file.type)) return fail("This file type is not allowed");
    const { data: lesson, error: lessonError } = await supabase.from("lessons").select("id,module_id,resources,modules!inner(course_id)").eq("id", lessonId).maybeSingle();
    if (lessonError || !lesson) return fail("Lesson not found", 404);
    const moduleData = lesson.modules as unknown as { course_id: string };
    if (moduleData.course_id !== courseId) return fail("Lesson does not belong to the selected course");
    const cleanName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-120);
    const path = `${courseId}/${lessonId}/${crypto.randomUUID()}-${cleanName}`;
    const { error: uploadError } = await supabase.storage.from("course-resources").upload(path, file, { contentType: file.type, upsert: false });
    if (uploadError) return fail(uploadError.message);
    const existing = Array.isArray(lesson.resources) ? lesson.resources as unknown[] : [];
    const next = [...existing, { title: file.name, path, type: file.type, size: file.size, uploaded_at: new Date().toISOString() }];
    const { error: updateError } = await supabase.from("lessons").update({ resources: next }).eq("id", lessonId);
    if (updateError) {
      await supabase.storage.from("course-resources").remove([path]);
      return fail(updateError.message);
    }
    return NextResponse.json({ message: "Resource uploaded", resource: { title: file.name, path } }, { status: 201 });
  }
  if (resource === "submissions") {
    const body = await request.json();
    const assignmentId = typeof body?.assignment_id === "string" ? body.assignment_id.trim() : "";
    const submissionText = typeof body?.submission_text === "string" ? body.submission_text.trim() : "";
    const submissionUrl = typeof body?.submission_url === "string" ? body.submission_url.trim() : "";

    if (!assignmentId || (!submissionText && !submissionUrl)) return fail("Assignment and submission content are required.");
    if (submissionText.length > 10000 || submissionUrl.length > 2000) return fail("Submission text or link is too long.");
    if (submissionUrl) {
      try {
        const parsed = new URL(submissionUrl);
        if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return fail("Use a valid HTTP or HTTPS project link.");
      } catch {
        return fail("Enter a valid project link.");
      }
    }

    const { data: assignment, error: assignmentError } = await supabase
      .from("assignments")
      .select("id,course_id,is_published,due_at")
      .eq("id", assignmentId)
      .eq("is_published", true)
      .maybeSingle();
    if (assignmentError || !assignment) return fail("Assignment not found or unavailable.", 404);

    const now = new Date();
    if (assignment.due_at && new Date(assignment.due_at).getTime() < now.getTime()) return fail("The assignment deadline has passed.", 409);

    const { data: enrollment, error: enrollmentError } = await supabase
      .from("enrollments")
      .select("id,starts_at,expires_at,status")
      .eq("student_id", userId)
      .eq("course_id", assignment.course_id)
      .eq("status", "active")
      .maybeSingle();
    if (enrollmentError || !enrollment) return fail("Active course enrolment required.", 403);
    if (enrollment.starts_at && new Date(enrollment.starts_at).getTime() > now.getTime()) return fail("Your course access has not started yet.", 403);
    if (enrollment.expires_at && new Date(enrollment.expires_at).getTime() <= now.getTime()) return fail("Your course access has expired.", 403);

    const { data: existingSubmission, error: existingError } = await supabase
      .from("submissions")
      .select("id")
      .eq("assignment_id", assignmentId)
      .eq("student_id", userId)
      .maybeSingle();
    if (existingError) return fail("Could not check your previous submission.", 500);
    if (existingSubmission) return fail("You have already submitted this assignment.", 409);

    const { data, error } = await supabase.from("submissions").insert({
      assignment_id: assignmentId,
      student_id: userId,
      submission_text: submissionText || null,
      submission_url: submissionUrl || null,
      status: "submitted",
      submitted_at: now.toISOString()
    }).select().single();
    if (error) return fail(error.message);
    return NextResponse.json({ item: data }, { status: 201 });
  }
  // FINAL_SUBMISSION_VALIDATION_V1
  if (resource === "reviews") {
    const body = await request.json();
    const courseId = typeof body?.course_id === "string" ? body.course_id : "";
    const rating = Number(body?.rating);
    const reviewText = typeof body?.review === "string" ? body.review.trim() : "";
    if (!courseId || !Number.isInteger(rating) || rating < 1 || rating > 5) return fail("Course and rating from 1 to 5 are required.");
    if (reviewText.length > 3000) return fail("Review must be 3,000 characters or fewer.");

    const now = new Date();
    const { data: enrollment, error: enrollmentError } = await supabase
      .from("enrollments")
      .select("id,starts_at,expires_at,status")
      .eq("student_id", userId)
      .eq("course_id", courseId)
      .eq("status", "active")
      .maybeSingle();
    if (enrollmentError || !enrollment) return fail("An active course enrolment is required before reviewing.", 403);
    if (enrollment.starts_at && new Date(enrollment.starts_at).getTime() > now.getTime()) return fail("Your course access has not started yet.", 403);
    if (enrollment.expires_at && new Date(enrollment.expires_at).getTime() <= now.getTime()) return fail("Your course access has expired.", 403);

    const { data, error } = await supabase.from("course_reviews").upsert({
      course_id: courseId,
      student_id: userId,
      rating,
      review: reviewText || null,
      status: "pending"
    }, { onConflict: "course_id,student_id" }).select().single();
    if (error) return fail(error.message);
    return NextResponse.json({ item: data }, { status: 201 });
  }
  // FINAL_REVIEW_VALIDATION_V1
  if (resource === "assignments" || resource === "grade") {
    if (!isAdmin) return fail("Admin access required", 403);
    const body = await request.json();
    if (resource === "assignments") {
      if (!body.course_id || !body.title) return fail("Course and title are required");
      const { data, error } = await supabase.from("assignments").insert({ course_id: body.course_id, title: String(body.title).slice(0, 200), instructions: String(body.instructions || ""), weight: Number(body.weight || 0), due_at: body.due_at || null, is_published: Boolean(body.is_published) }).select().single();
      if (error) return fail(error.message);
      return NextResponse.json({ item: data }, { status: 201 });
    }
    const score = Number(body.score);
    const feedback = typeof body.feedback === "string" ? body.feedback.trim() : "";
    if (typeof body.submission_id !== "string" || !body.submission_id || !Number.isFinite(score) || score < 0 || score > 100) return fail("Submission and score from 0 to 100 are required.");
    if (feedback.length > 3000) return fail("Feedback must be 3,000 characters or fewer.");
    const { data, error } = await supabase.from("submissions").update({ score, feedback: feedback || null, status: "graded", reviewed_at: new Date().toISOString() }).eq("id", body.submission_id).select().single();
    if (error) return fail(error.message);
    if (!data) return fail("Submission not found.", 404);
    return NextResponse.json({ item: data });
    // FINAL_GRADE_VALIDATION_V1
  }
  return fail("Unknown resource", 404);
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ resource: string }> }) {
  const ctx = await context();
  if ("response" in ctx) return ctx.response;
  if (!ctx.isAdmin) return fail("Admin access required", 403);
  const { resource } = await params;
  const body = await request.json();
  if (resource !== "reviews") return fail("Unsupported update", 404);
  const reviewId = typeof body?.id === "string" ? body.id : "";
  const allowedStatuses = ["pending", "published", "hidden"];
  if (!reviewId || !allowedStatuses.includes(body?.status)) return fail("A valid review ID and moderation status are required.");
  const { data, error } = await ctx.supabase.from("course_reviews").update({ status: body.status }).eq("id", reviewId).select().maybeSingle();
  if (error) return fail(error.message);
  if (!data) return fail("Review not found.", 404);
  return NextResponse.json({ item: data });
  // FINAL_REVIEW_MODERATION_V1
}
