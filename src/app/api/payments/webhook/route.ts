
import { NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type PaystackEvent = {
  event?: string;
  data?: {
    reference?: string;
  };
};

type PaystackVerification = {
  status?: boolean;
  data?: {
    status?: string;
    reference?: string;
    amount?: number;
    currency?: string;
    customer?: {
      email?: string;
    };
  };
};

export async function POST(request: Request) {
  try {
    const secretKey = process.env.PAYSTACK_SECRET_KEY;
    const signature = request.headers.get("x-paystack-signature");

    if (!secretKey || !signature) {
      return NextResponse.json(
        { error: "Webhook authentication failed." },
        { status: 401 }
      );
    }

    // Verify the original request body using Paystack's signature.
    const rawBody = await request.text();

    const expectedSignature = createHmac("sha512", secretKey)
      .update(rawBody)
      .digest("hex");

    if (!/^[a-f0-9]{128}$/i.test(signature)) {
      return NextResponse.json(
        { error: "Invalid webhook signature." },
        { status: 401 }
      );
    }

    const receivedBuffer = Buffer.from(signature, "hex");
    const expectedBuffer = Buffer.from(expectedSignature, "hex");

    if (
      receivedBuffer.length !== expectedBuffer.length ||
      !timingSafeEqual(receivedBuffer, expectedBuffer)
    ) {
      return NextResponse.json(
        { error: "Webhook signature could not be verified." },
        { status: 401 }
      );
    }

    let event: PaystackEvent;

    try {
      event = JSON.parse(rawBody) as PaystackEvent;
    } catch {
      return NextResponse.json(
        { error: "Invalid webhook payload." },
        { status: 400 }
      );
    }

    // Only process successful charge notifications.
    if (event.event !== "charge.success") {
      return NextResponse.json({ received: true });
    }

    const reference = event.data?.reference;

    if (
      typeof reference !== "string" ||
      !reference.trim() ||
      reference.length > 100
    ) {
      return NextResponse.json(
        { error: "Invalid payment reference." },
        { status: 400 }
      );
    }

    const admin = createAdminClient();

    // Find the original payment record.
    const { data: payment, error: paymentError } = await admin
      .from("payments")
      .select(
        "id,student_id,course_id,provider,reference,amount_kobo,currency,status"
      )
      .eq("reference", reference)
      .maybeSingle();

    if (paymentError) {
      return NextResponse.json(
        { error: "Could not retrieve payment record." },
        { status: 500 }
      );
    }

    if (!payment) {
      return NextResponse.json(
        { error: "Payment record not found." },
        { status: 404 }
      );
    }

    if (
      payment.provider !== "paystack" ||
      !payment.course_id ||
      payment.currency !== "NGN" ||
      payment.status === "failed"
    ) {
      return NextResponse.json(
        { error: "Payment record is invalid." },
        { status: 400 }
      );
    }

    // Verify the transaction directly with Paystack.
    const verifyResponse = await fetch(
      `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${secretKey}`,
        },
        cache: "no-store",
      }
    );

    const verification =
      (await verifyResponse.json().catch(() => null)) as
        | PaystackVerification
        | null;

    if (
      !verifyResponse.ok ||
      !verification?.status ||
      !verification.data
    ) {
      return NextResponse.json(
        { error: "Could not verify transaction with Paystack." },
        { status: 502 }
      );
    }

    const transaction = verification.data;

    if (transaction.status !== "success") {
      return NextResponse.json(
        {
          received: true,
          message: "Payment is not yet successful.",
        },
        { status: 200 }
      );
    }

    // Match the transaction against the saved payment.
    const actualAmount = Number(transaction.amount);
    const expectedAmount = Number(payment.amount_kobo);

    if (
      transaction.reference !== payment.reference ||
      !Number.isSafeInteger(actualAmount) ||
      actualAmount !== expectedAmount ||
      transaction.currency !== payment.currency
    ) {
      return NextResponse.json(
        { error: "Verified payment details do not match." },
        { status: 400 }
      );
    }

    // Verify that the transaction belongs to the saved student.
    const { data: userData, error: userError } =
      await admin.auth.admin.getUserById(payment.student_id);

    if (userError || !userData.user?.email) {
      return NextResponse.json(
        { error: "Could not verify payment customer." },
        { status: 500 }
      );
    }

    const expectedEmail = userData.user.email.toLowerCase();
    const actualEmail = transaction.customer?.email?.toLowerCase();

    if (!actualEmail || actualEmail !== expectedEmail) {
      return NextResponse.json(
        { error: "Payment customer email does not match." },
        { status: 400 }
      );
    }

    // Mark the payment successful.
    if (payment.status === "pending") {
      const { data: updatedPayment, error: updateError } = await admin
        .from("payments")
        .update({
          status: "success",
          verified_at: new Date().toISOString(),
        })
        .eq("id", payment.id)
        .eq("status", "pending")
        .select("id")
        .maybeSingle();

      if (updateError) {
        return NextResponse.json(
          { error: "Could not update payment status." },
          { status: 500 }
        );
      }

      if (!updatedPayment) {
        const { data: latestPayment, error: latestError } = await admin
          .from("payments")
          .select("status")
          .eq("id", payment.id)
          .maybeSingle();

        if (latestError || latestPayment?.status !== "success") {
          return NextResponse.json(
            { error: "Payment confirmation is being processed." },
            { status: 409 }
          );
        }
      }
    } else if (payment.status !== "success") {
      return NextResponse.json(
        { error: "Payment is not eligible for activation." },
        { status: 409 }
      );
    }

    // Retrieve the course access duration.
    const { data: course, error: courseError } = await admin
      .from("courses")
      .select("id,access_duration_days")
      .eq("id", payment.course_id)
      .maybeSingle();

    const accessDays = Number(course?.access_duration_days);

    if (
      courseError ||
      !course ||
      !Number.isSafeInteger(accessDays) ||
      accessDays <= 0
    ) {
      return NextResponse.json(
        {
          error: "Payment confirmed, but course access needs attention.",
        },
        { status: 500 }
      );
    }

    // Check whether the student already has active course access.
    const now = new Date();

    const { data: existingEnrollments, error: enrollmentCheckError } =
      await admin
        .from("enrollments")
        .select("id")
        .eq("student_id", payment.student_id)
        .eq("course_id", course.id)
        .eq("status", "active")
        .gt("expires_at", now.toISOString())
        .limit(1);

    if (enrollmentCheckError) {
      return NextResponse.json(
        { error: "Could not check existing course access." },
        { status: 500 }
      );
    }

    // Create a new enrollment or reactivate an expired one.
    if (!existingEnrollments || existingEnrollments.length === 0) {
      const startsAt = new Date();
      const expiresAt = new Date(
        startsAt.getTime() + accessDays * 86400000
      );

      const { error: enrollmentError } = await admin
        .from("enrollments")
        .upsert(
          {
            student_id: payment.student_id,
            course_id: course.id,
            status: "active",
            starts_at: startsAt.toISOString(),
            expires_at: expiresAt.toISOString(),
          },
          {
            onConflict: "student_id,course_id",
          }
        );

      if (enrollmentError) {
        return NextResponse.json(
          {
            error: "Payment confirmed, but course activation failed.",
          },
          { status: 500 }
        );
      }
    }

    return NextResponse.json({
      received: true,
      success: true,
      message: "Payment confirmed and course access activated.",
    });
  } catch {
    return NextResponse.json(
      { error: "An unexpected webhook error occurred." },
      { status: 500 }
    );
  }
}
