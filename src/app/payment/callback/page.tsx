import { Suspense } from "react";
import PaymentCallbackClient from "./PaymentCallbackClient";

export default function PaymentCallbackPage() {
  return (
    <Suspense
      fallback={
        <main className="rw-learning">
          <section className="rw-course-detail">
            <p className="rw-muted">Loading payment confirmation...</p>
          </section>
        </main>
      }
    >
      <PaymentCallbackClient />
    </Suspense>
  );
}
