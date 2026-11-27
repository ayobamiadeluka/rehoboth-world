
"use client";

import { useState } from "react";

export default function ConsultancyEnquiryForm() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    service_type: "",
    message: "",
  });

  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [success, setSuccess] = useState(false);

  function updateField(field: keyof typeof form, value: string) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setSubmitting(true);
    setFeedback("");
    setSuccess(false);

    try {
      const response = await fetch("/api/consultancy-enquiries", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(form),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Submission failed.");
      }

      setSuccess(true);
      setFeedback(
        "Thank you. Your enquiry has been received. We will review your message."
      );

      setForm({
        name: "",
        email: "",
        service_type: "",
        message: "",
      });
    } catch (error) {
      setFeedback(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section
      id="enquiry"
      className="bg-[#f8f5fa] py-16"
    >
      <div className="container">
        <div className="mx-auto max-w-3xl">
          <div className="text-center">
            <p className="eyebrow text-[var(--gold)]">
              Start a conversation
            </p>

            <h2 className="mt-3 text-3xl font-black text-[var(--purple-dark)]">
              Tell us what you&apos;re building.
            </h2>

            <p className="mt-4 leading-8 text-[var(--muted)]">
              Share your goals, ideas or challenges. Your enquiry will
              be reviewed by the Rechobothworld team.
            </p>
          </div>

          <form
            onSubmit={handleSubmit}
            className="mt-10 space-y-5 rounded-2xl bg-white p-6 shadow-sm sm:p-8"
          >
            <div className="grid gap-5 md:grid-cols-2">
              <label className="block">
                <span className="mb-2 block text-sm font-semibold text-gray-700">
                  Your name *
                </span>

                <input
                  required
                  maxLength={120}
                  value={form.name}
                  onChange={(event) =>
                    updateField("name", event.target.value)
                  }
                  placeholder="Enter your name"
                  className="w-full rounded-xl border border-gray-200 p-3 outline-none focus:border-purple-500"
                />
              </label>

              <label className="block">
                <span className="mb-2 block text-sm font-semibold text-gray-700">
                  Email address *
                </span>

                <input
                  required
                  type="email"
                  maxLength={254}
                  value={form.email}
                  onChange={(event) =>
                    updateField("email", event.target.value)
                  }
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-gray-200 p-3 outline-none focus:border-purple-500"
                />
              </label>
            </div>

            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-gray-700">
                Area of interest *
              </span>

              <select
                required
                value={form.service_type}
                onChange={(event) =>
                  updateField("service_type", event.target.value)
                }
                className="w-full rounded-xl border border-gray-200 bg-white p-3 outline-none focus:border-purple-500"
              >
                <option value="">Choose an area</option>
                <option value="Brand strategy">
                  Brand strategy
                </option>
                <option value="Business growth">
                  Business growth
                </option>
                <option value="Digital transformation">
                  Digital transformation
                </option>
                <option value="Marketing and positioning">
                  Marketing and positioning
                </option>
                <option value="Business development">
                  Business development
                </option>
                <option value="Other consultancy">
                  Other consultancy
                </option>
              </select>
            </label>

            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-gray-700">
                Tell us about your goals or challenges *
              </span>

              <textarea
                required
                rows={7}
                maxLength={5000}
                value={form.message}
                onChange={(event) =>
                  updateField("message", event.target.value)
                }
                placeholder="Describe what you are working on and how you would like us to help..."
                className="w-full rounded-xl border border-gray-200 p-3 outline-none focus:border-purple-500"
              />

              <span className="mt-1 block text-right text-xs text-gray-400">
                {form.message.length}/5000
              </span>
            </label>

            {feedback && (
              <div
                role="status"
                className={`rounded-xl p-4 text-sm ${
                  success
                    ? "bg-green-50 text-green-800"
                    : "bg-red-50 text-red-700"
                }`}
              >
                {feedback}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="btn-gold w-full justify-center disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? "Submitting enquiry..." : "Submit enquiry"}
            </button>

            <p className="text-center text-xs text-gray-400">
              Your information will only be used to respond to your enquiry.
            </p>
          </form>
        </div>
      </div>
    </section>
  );
}
