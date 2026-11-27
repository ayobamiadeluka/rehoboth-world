
"use client";

import { FormEvent, useState } from "react";

type Props = { partnershipTypes: string[] };

export default function ProposalForm({ partnershipTypes }: Props) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [failed, setFailed] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    // Save the form reference before the asynchronous request.
    const formElement = event.currentTarget;
    const form = new FormData(formElement);

    setBusy(true);
    setMessage("");

    try {
      const response = await fetch("/api/partnership-enquiries", {
        method: "POST",
        body: form,
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Submission failed.");
      }

      // Reset the saved form reference after successful submission.
      formElement.reset();

      setFailed(false);
      setMessage(result.message || "Partnership proposal submitted successfully.");
    } catch (error) {
      setFailed(true);
      setMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={submit}
      className="space-y-5 rounded-3xl border border-purple-100 bg-white p-6 shadow-sm md:p-8"
    >
      <div>
        <h2 className="text-2xl font-black text-[#321039]">
          Propose a partnership
        </h2>
        <p className="mt-2 text-sm text-gray-600">
          Tell us about your organisation and the collaboration you have in mind.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <label className="text-sm font-semibold text-gray-700">
          Organisation name *
          <input
            name="organisation_name"
            required
            maxLength={180}
            className="mt-2 w-full rounded-xl border p-3 font-normal"
          />
        </label>

        <label className="text-sm font-semibold text-gray-700">
          Contact person&apos;s name *
          <input
            name="contact_name"
            required
            maxLength={140}
            className="mt-2 w-full rounded-xl border p-3 font-normal"
          />
        </label>

        <label className="text-sm font-semibold text-gray-700">
          Email address *
          <input
            name="email"
            type="email"
            required
            maxLength={254}
            className="mt-2 w-full rounded-xl border p-3 font-normal"
          />
        </label>

        <label className="text-sm font-semibold text-gray-700">
          Phone number
          <input
            name="phone"
            type="tel"
            maxLength={40}
            className="mt-2 w-full rounded-xl border p-3 font-normal"
          />
        </label>

        <label className="text-sm font-semibold text-gray-700 md:col-span-2">
          Organisation website
          <input
            name="website"
            type="url"
            placeholder="https://"
            className="mt-2 w-full rounded-xl border p-3 font-normal"
          />
        </label>

        <label className="text-sm font-semibold text-gray-700 md:col-span-2">
          Partnership category *
          <select
            name="partnership_type"
            required
            className="mt-2 w-full rounded-xl border bg-white p-3 font-normal"
          >
            <option value="">Choose a category</option>

            {partnershipTypes.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}

            {partnershipTypes.length === 0 && (
              <option value="General collaboration">
                General collaboration
              </option>
            )}
          </select>
        </label>
      </div>

      <label className="block text-sm font-semibold text-gray-700">
        Your proposal *
        <textarea
          name="proposal"
          required
          minLength={20}
          maxLength={6000}
          rows={6}
          placeholder="Describe the opportunity, shared goals and how you imagine working together..."
          className="mt-2 w-full rounded-xl border p-3 font-normal"
        />
      </label>

      <label className="block text-sm font-semibold text-gray-700">
        Supporting document (optional)
        <input
          name="attachment"
          type="file"
          accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          className="mt-2 block w-full rounded-xl border p-3 font-normal"
        />
        <span className="mt-1 block text-xs font-normal text-gray-500">
          PDF, DOC or DOCX. Maximum 5 MB.
        </span>
      </label>

      {message && (
        <p
          role="status"
          className={`rounded-xl p-3 text-sm ${
            failed
              ? "bg-red-50 text-red-700"
              : "bg-green-50 text-green-700"
          }`}
        >
          {message}
        </p>
      )}

      <button
        type="submit"
        disabled={busy}
        className="rounded-full bg-[#38204d] px-7 py-3 font-bold text-white disabled:opacity-60"
      >
        {busy ? "Submitting..." : "Submit partnership proposal"}
      </button>
    </form>
  );
}

