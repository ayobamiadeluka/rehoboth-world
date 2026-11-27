"use client";

import { useEffect, useState } from "react";

type VerificationResult = {
  valid: boolean;
  message?: string;
  certificate?: {
    learner_name: string;
    course_title: string;
    final_score: number;
    issued_at: string;
  };
};

export default function VerifyCertificatePage() {
  const [code, setCode] = useState("");
  const [result, setResult] = useState<VerificationResult | null>(null);
  const [busy, setBusy] = useState(false);

  async function runVerification(value: string) {
    const cleanCode = value.trim();
    if (!cleanCode) {
      setResult({ valid: false, message: "Enter a certificate verification code." });
      return;
    }

    setBusy(true);
    setResult(null);

    try {
      const response = await fetch(
        `/api/verify-certificate?code=${encodeURIComponent(cleanCode)}`,
        { cache: "no-store" }
      );
      const payload = await response.json();
      setResult(payload);
    } catch {
      setResult({
        valid: false,
        message: "Unable to verify this certificate right now. Please try again.",
      });
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    const initialCode = new URLSearchParams(window.location.search).get("code");
    if (initialCode) {
      setCode(initialCode);
      void runVerification(initialCode);
    }
  }, []);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await runVerification(code);
  }

  return (
    <main className="mx-auto max-w-xl px-5 py-16 text-slate-900">
      <p className="text-sm font-semibold uppercase tracking-widest text-purple-700">
        Rechobothworld
      </p>
      <h1 className="mt-2 text-3xl font-bold">Certificate verification</h1>
      <p className="mt-2 text-slate-600">
        Enter the verification code printed on a Rechobothworld certificate.
      </p>

      <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-2 sm:flex-row">
        <input
          required
          maxLength={160}
          className="min-w-0 flex-1 rounded-lg border p-3"
          value={code}
          onChange={(event) => setCode(event.target.value)}
          placeholder="Verification code"
          aria-label="Certificate verification code"
        />
        <button
          type="submit"
          disabled={busy}
          className="rounded-lg bg-purple-700 px-5 py-3 font-semibold text-white disabled:opacity-60"
        >
          {busy ? "Checking..." : "Verify"}
        </button>
      </form>

      {result && (
        <section
          className={`mt-6 rounded-xl border p-5 ${
            result.valid
              ? "border-green-200 bg-green-50"
              : "border-amber-200 bg-amber-50"
          }`}
          aria-live="polite"
        >
          <h2 className="font-bold">
            {result.valid ? "Certificate is valid" : "Certificate not verified"}
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            {result.message || (result.valid ? "This certificate is recorded in our system." : "")}
          </p>

          {result.valid && result.certificate && (
            <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-slate-500">Learner</dt>
                <dd className="font-semibold">{result.certificate.learner_name || "Learner"}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Course</dt>
                <dd className="font-semibold">{result.certificate.course_title}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Final score</dt>
                <dd className="font-semibold">{result.certificate.final_score}%</dd>
              </div>
              <div>
                <dt className="text-slate-500">Date issued</dt>
                <dd className="font-semibold">
                  {new Date(result.certificate.issued_at).toLocaleDateString("en-NG", {
                    dateStyle: "medium",
                  })}
                </dd>
              </div>
            </dl>
          )}
        </section>
      )}
    </main>
  );
}