
import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const { data: authData, error: authError } =
      await supabase.auth.getUser();

    if (authError || !authData.user) {
      return NextResponse.json(
        { error: "Please sign in before making a payment." },
        { status: 401 }
      );
    }

    if (!authData.user.email) {
      return NextResponse.json(
        { error: "Your account needs an email address before checkout." },
        { status: 400 }
      );
    }

    let body: { courseId?: string };

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid request." },
        { status: 400 }
      );
    }

    if (
      typeof body.courseId !== "string" ||
      !body.courseId.trim()
    ) {
      return NextResponse.json(
        { error: "A valid course is required." },
        { status: 400 }
      );
    }

    const admin = createAdminClient();

    const { data: course, error: courseError } = await admin
      .from("courses")
      .select("id,title,price_kobo,status")
      .eq("id", body.courseId)
      .eq("status", "published")
      .maybeSingle();

    if (courseError || !course) {
      return NextResponse.json(
        { error: "Course not found or unavailable." },
        { status: 404 }
      );
    }

    const amount = Number(course.price_kobo);

    if (!Number.isSafeInteger(amount) || amount <= 0) {
      return NextResponse.json(
        { error: "This course does not require a paid checkout." },
        { status: 400 }
      );
    }

    const now = new Date().toISOString();

    const { data: activeEnrollments, error: enrollmentError } =
      await admin
        .from("enrollments")
        .select("id")
        .eq("student_id", authData.user.id)
        .eq("course_id", course.id)
        .eq("status", "active")
        .gt("expires_at", now)
        .limit(1);

    if (enrollmentError) {
      return NextResponse.json(
        { error: "Could not check your course access." },
        { status: 500 }
      );
    }

    if (activeEnrollments && activeEnrollments.length > 0) {
      return NextResponse.json(
        { error: "You already have active access to this course." },
        { status: 409 }
      );
    }

    const secretKey = process.env.PAYSTACK_SECRET_KEY;

    if (!secretKey) {
      return NextResponse.json(
        { error: "Payment configuration is incomplete." },
        { status: 500 }
      );
    }

    const reference =
      `RW-${Date.now()}-${randomUUID().replace(/-/g, "")}`;

    const { data: payment, error: paymentError } = await admin
      .from("payments")
      .insert({
        student_id: authData.user.id,
        course_id: course.id,
        provider: "paystack",
        reference,
        amount_kobo: amount,
        currency: "NGN",
        status: "pending",
      })
      .select("id")
      .single();

    if (paymentError || !payment) {
      return NextResponse.json(
        { error: "Could not create your payment record." },
        { status: 500 }
      );
    }

    const callbackUrl = new URL(
      "/payment/callback",
      request.url
    ).toString();

    const paystackResponse = await fetch(
      "https://api.paystack.co/transaction/initialize",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${secretKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: authData.user.email,
          amount,
          currency: "NGN",
          channels: ["card", "bank_transfer"],
          reference,
          callback_url: callbackUrl,
          metadata: {
            course_id: course.id,
            student_id: authData.user.id,
          },
        }),
        cache: "no-store",
      }
    );

    const result = (await paystackResponse.json().catch(() => null)) as
      | {
          status?: boolean;
          message?: string;
          data?: {
            authorization_url?: string;
            reference?: string;
          };
        }
      | null;

    if (
      !paystackResponse.ok ||
      !result?.status ||
      !result.data?.authorization_url ||
      result.data.reference !== reference
    ) {
      await admin
        .from("payments")
        .update({ status: "failed" })
        .eq("id", payment.id);

      return NextResponse.json(
        { error: "Could not start checkout. Please try again." },
        { status: 502 }
      );
    }

    return NextResponse.json({
      authorizationUrl: result.data.authorization_url,
      reference,
    });
  } catch {
    return NextResponse.json(
      { error: "A server error occurred while starting checkout." },
      { status: 500 }
    );
  }
}
