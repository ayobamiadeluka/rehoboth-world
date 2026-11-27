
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

    const { data: payment, error: paymentError } = await admin
      .from("payments")
      .select(
        "id,student_id,course_id,provider,reference,amount_kobo,currency,status,verified_at"
      )
      .eq("reference", reference)
      .maybeSingle();

    if (paymentError) {
      console.error("Webhook payment lookup error:", paymentError);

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
      payment.status === "failed" ||
      payment.status === "refunded"
    ) {
      return NextResponse.json(
        { error: "Payment record is not eligible for activation." },
        { status: 400 }
      );
    }

    if (payment.status !== "pending" && payment.status !== "success") {
      return NextResponse.json(
        { error: "Payment is not eligible for activation." },
        { status: 409 }
      );
    }

    // Independently verify the transaction with Paystack.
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

    // Confirm that the Paystack customer belongs to this student.
    const { data: userData, error: userError } =
      await admin.auth.admin.getUserById(payment.student_id);

    if (userError || !userData.user?.email) {
      console.error("Webhook customer lookup error:", userError);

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

    // Mark the payment successful, without overwriting an existing success.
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
        console.error("Webhook payment update error:", updateError);

        return NextResponse.json(
          { error: "Could not update payment status." },
          { status: 500 }
        );
      }

      if (!updatedPayment) {
        const { data: latestPayment, error: latestError } = await admin
          .from("payments")
          .select("status,verified_at")
          .eq("id", payment.id)
          .maybeSingle();

        if (
          latestError ||
          latestPayment?.status !== "success"
        ) {
          return NextResponse.json(
            { error: "Payment confirmation is being processed." },
            { status: 409 }
          );
        }

        if (!latestPayment.verified_at) {
          const { error: timestampError } = await admin
            .from("payments")
            .update({ verified_at: new Date().toISOString() })
            .eq("id", payment.id)
            .eq("status", "success")
            .is("verified_at", null);

          if (timestampError) {
            console.error(
              "Webhook verification timestamp error:",
              timestampError
            );

            return NextResponse.json(
              { error: "Could not finalize payment verification." },
              { status: 500 }
            );
          }
        }
      }
    } else if (!payment.verified_at) {
      const { error: timestampError } = await admin
        .from("payments")
        .update({ verified_at: new Date().toISOString() })
        .eq("id", payment.id)
        .eq("status", "success")
        .is("verified_at", null);

      if (timestampError) {
        console.error(
          "Webhook verification timestamp error:",
          timestampError
        );

        return NextResponse.json(
          { error: "Could not finalize payment verification." },
          { status: 500 }
        );
      }
    }

    // Activate access through the same atomic function as the callback.
    const { data: activationResult, error: activationError } =
      await admin.rpc("activate_paid_course_enrollment", {
        p_payment_id: payment.id,
      });

    if (activationError) {
      console.error("Webhook course activation error:", activationError);

      return NextResponse.json(
        { error: "Payment confirmed, but course activation failed." },
        { status: 500 }
      );
    }

    if (
      activationResult !== "activated" &&
      activationResult !== "already_active" &&
      activationResult !== "already_processed"
    ) {
      console.error(
        "Unexpected webhook activation result:",
        activationResult
      );

      return NextResponse.json(
        { error: "Unexpected course activation result." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      received: true,
      success: true,
      message: "Payment confirmed and course access processed.",
    });
  } catch (error) {
    console.error("Paystack webhook error:", error);

    return NextResponse.json(
      { error: "An unexpected webhook error occurred." },
      { status: 500 }
    );
  }
}
