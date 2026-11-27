"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function EnrollButton({
  courseId,
  priceKobo,
}: {
  courseId: string;
  priceKobo: number;
}) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const router = useRouter();

  async function handleAction() {
    setBusy(true);
    setMessage("");

    try {
      const isPaid = priceKobo > 0;

      const response = await fetch(
        isPaid ? "/api/payments/initialize" : "/api/enrollments",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ courseId }),
        }
      );

      const result = await response.json();

      if (response.status === 401) {
        router.push("/login?next=/dashboard");
        return;
      }

      if (!response.ok) {
        setMessage(result.error || "We could not process your request.");
        return;
      }

      if (isPaid) {
        if (!result.authorizationUrl) {
          setMessage("Checkout could not be opened. Please try again.");
          return;
        }

        window.location.assign(result.authorizationUrl);
        return;
      }

      setMessage(result.message || "You are enrolled!");
      router.push("/dashboard");
      router.refresh();
    } catch {
      setMessage("A network error occurred. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rw-enroll-wrap">
      <button
        className="rw-button"
        type="button"
        onClick={handleAction}
        disabled={busy}
      >
        {busy
          ? isPaidLabel(priceKobo, "Opening checkout...", "Enrolling...")
          : priceKobo > 0
            ? "Pay securely with Paystack"
            : "Enrol in this free course"}
      </button>

      {priceKobo > 0 && (
        <p className="rw-muted">
          You will be redirected to Paystack to complete your payment securely.
        </p>
      )}

      {message && (
        <p className="rw-notice" role="status">
          {message}
        </p>
      )}
    </div>
  );
}

function isPaidLabel(
  price: number,
  paidText: string,
  freeText: string
) {
  return price > 0 ? paidText : freeText;
}
