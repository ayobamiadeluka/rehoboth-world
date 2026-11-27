"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

type PaymentState = "checking" | "success" | "failed";

export default function PaymentCallbackPage() {
  const searchParams = useSearchParams();
  const reference = searchParams.get("reference");
  const [state, setState] = useState<PaymentState>("checking");
  const [message, setMessage] = useState(
    "Confirming your payment securely..."
  );

  useEffect(() => {
    let cancelled = false;

    async function verifyPayment() {
      if (!reference) {
        setState("failed");
        setMessage("Payment reference is missing.");
        return;
      }

      try {
        const response = await fetch(
          `/api/payments/verify?reference=${encodeURIComponent(reference)}`,
          { method: "GET", cache: "no-store" }
        );

        const result = await response.json();

        if (cancelled) return;

        if (response.status === 202) {
          setMessage(
            result.error || "Your payment is still processing. Please check again shortly."
          );
          setState("failed");
          return;
        }

        if (!response.ok || !result.success) {
          setMessage(
            result.error || "We could not confirm your payment."
          );
          setState("failed");
          return;
        }

        setMessage(
          result.message || "Your payment was verified successfully."
        );
        setState("success");
      } catch {
        if (cancelled) return;
        setMessage(
          "We could not contact the payment verification service. Please try again."
        );
        setState("failed");
      }
    }

    verifyPayment();

    return () => {
      cancelled = true;
    };
  }, [reference]);

  return (
    <main className="rw-learning">
      <section className="rw-course-detail">
        <div className="rw-enroll-wrap">
          <h1>
            {state === "checking"
              ? "Verifying payment"
              : state === "success"
                ? "Payment successful"
                : "Payment confirmation"}
          </h1>

          <p className="rw-muted" role="status">
            {message}
          </p>

          {state === "checking" && <p>Please wait...</p>}

          {state === "success" && (
            <Link className="rw-button" href="/dashboard">
              Go to My Learning
            </Link>
          )}

          {state === "failed" && (
            <div>
              <Link className="rw-button" href="/dashboard">
                Go to dashboard
              </Link>
              <p className="rw-muted">
                If money was deducted but payment is not confirmed, please
                contact support with your payment reference.
              </p>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
