"use client";

import { useState } from "react";

type Enquiry = {
  id: string;
  organisation_name: string;
  contact_name: string;
  email: string;
  phone: string | null;
  website: string | null;
  partnership_type: string;
  proposal: string;
  attachment_url: string | null;
  status: string;
  admin_notes: string | null;
  created_at: string;
};

type Content = {
  headline?: string | null;
  introduction?: string | null;
  collaboration_vision?: string | null;
  collaboration_approach?: string | null;
  partnership_types?: string[] | null;
  cta_heading?: string | null;
  cta_text?: string | null;
  banner_image_url?: string | null;
  logo_image_url?: string | null;
};

const statuses = ["new", "under_review", "contacted", "accepted", "declined", "closed"];

export default function PartnershipsManager({
  initialContent,
  initialEnquiries,
}: {
  initialContent: Content | null;
  initialEnquiries: Enquiry[];
}) {
  const [content, setContent] = useState<Content>(initialContent || {});
  const [enquiries, setEnquiries] = useState(initialEnquiries);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  function update(field: keyof Content, value: string | string[]) {
    setContent((current) => ({ ...current, [field]: value }));
  }

  async function saveContent() {
    setBusy(true);
    setMessage("");

    const response = await fetch("/api/admin/partnerships", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...content,
        partnership_types: Array.isArray(content.partnership_types)
          ? content.partnership_types
          : [],
      }),
    });

    const result = await response.json();
    setBusy(false);

    if (!response.ok) {
      setMessage(result.error || "Could not save partnership content.");
      return;
    }

    setContent(result.content);
    setMessage("Partnership page updated successfully.");
  }

  async function saveEnquiry(enquiry: Enquiry) {
    const response = await fetch(`/api/admin/partnerships/${enquiry.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status: enquiry.status,
        admin_notes: enquiry.admin_notes || "",
      }),
    });

    const result = await response.json();

    if (!response.ok) {
      setMessage(result.error || "Could not update proposal.");
      return;
    }

    setEnquiries((current) =>
      current.map((item) => item.id === enquiry.id ? result.item : item)
    );
    setMessage("Proposal record updated.");
  }

  function field(label: string, key: keyof Content, multiline = false) {
    const value = typeof content[key] === "string" ? content[key] as string : "";

    return (
      <label className="block text-sm font-semibold text-gray-700">
        {label}
        {multiline ? (
          <textarea rows={4} value={value} onChange={(event) => update(key, event.target.value)} className="mt-2 w-full rounded-xl border p-3 font-normal" />
        ) : (
          <input value={value} onChange={(event) => update(key, event.target.value)} className="mt-2 w-full rounded-xl border p-3 font-normal" />
        )}
      </label>
    );
  }

  return (
    <div className="space-y-12">
      <section className="rounded-3xl bg-white p-6 shadow-sm md:p-8">
        <h2 className="text-2xl font-black text-[#321039]">Public page content</h2>
        <p className="mt-2 text-sm text-gray-500">All text on the public Partnerships page is managed here.</p>

        <div className="mt-7 grid gap-5 md:grid-cols-2">
          {field("Main headline", "headline")}
          {field("CTA heading", "cta_heading")}
          {field("Introduction", "introduction", true)}
          {field("Collaboration vision", "collaboration_vision", true)}
          {field("Collaboration approach", "collaboration_approach", true)}
          {field("CTA text", "cta_text", true)}
          {field("Banner image URL", "banner_image_url")}
          {field("Logo image URL", "logo_image_url")}
          <label className="block text-sm font-semibold text-gray-700 md:col-span-2">
            Collaboration categories (one per line)
            <textarea
              rows={5}
              value={(content.partnership_types || []).join("\n")}
              onChange={(event) =>
                update(
                  "partnership_types",
                  event.target.value.split("\n").map((item) => item.trim()).filter(Boolean)
                )
              }
              placeholder={"Education partnerships\nTechnology collaborations\nCorporate partnerships"}
              className="mt-2 w-full rounded-xl border p-3 font-normal"
            />
          </label>
        </div>

        {message && <p className="mt-5 text-sm text-purple-800">{message}</p>}

        <button onClick={saveContent} disabled={busy} className="mt-6 rounded-full bg-[#38204d] px-7 py-3 font-bold text-white disabled:opacity-60">
          {busy ? "Saving..." : "Save partnership page"}
        </button>
      </section>

      <section>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl font-black text-[#321039]">Partnership proposals</h2>
            <p className="mt-2 text-sm text-gray-500">{enquiries.length} proposal(s) received</p>
          </div>
        </div>

        <div className="mt-6 space-y-5">
          {enquiries.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-purple-200 bg-white p-10 text-center text-gray-500">
              No partnership proposals have been submitted yet.
            </div>
          ) : enquiries.map((item) => (
            <article key={item.id} className="rounded-2xl border border-purple-100 bg-white p-6 shadow-sm">
              <div className="flex flex-wrap justify-between gap-3">
                <div>
                  <h3 className="text-xl font-black text-[#321039]">{item.organisation_name}</h3>
                  <p className="mt-1 text-sm text-gray-500">{item.contact_name} · {item.email}</p>
                  <p className="mt-1 text-xs text-gray-400">{new Date(item.created_at).toLocaleString()}</p>
                </div>
                <span className="h-fit rounded-full bg-purple-50 px-3 py-1 text-xs font-bold text-purple-800">
                  {item.partnership_type}
                </span>
              </div>

              <p className="mt-5 whitespace-pre-line leading-7 text-gray-700">{item.proposal}</p>

              <div className="mt-4 flex flex-wrap gap-4 text-sm">
                {item.phone && <span className="text-gray-600">Phone: {item.phone}</span>}
                {item.website && <a href={item.website} target="_blank" rel="noreferrer" className="font-semibold text-purple-700">Organisation website</a>}
                {item.attachment_url && (
                  <a href={`/api/admin/partnerships/${item.id}`} target="_blank" rel="noreferrer" className="font-semibold text-purple-700">
                    Open proposal attachment
                  </a>
                )}
              </div>

              <div className="mt-6 grid gap-4 md:grid-cols-2">
                <label className="text-sm font-semibold text-gray-700">
                  Proposal status
                  <select
                    value={item.status}
                    onChange={(event) =>
                      setEnquiries((current) => current.map((entry) =>
                        entry.id === item.id ? { ...entry, status: event.target.value } : entry
                      ))
                    }
                    className="mt-2 w-full rounded-xl border bg-white p-3"
                  >
                    {statuses.map((status) => <option key={status} value={status}>{status.replace("_", " ")}</option>)}
                  </select>
                </label>
                <label className="text-sm font-semibold text-gray-700">
                  Internal admin notes
                  <textarea
                    rows={3}
                    value={item.admin_notes || ""}
                    onChange={(event) =>
                      setEnquiries((current) => current.map((entry) =>
                        entry.id === item.id ? { ...entry, admin_notes: event.target.value } : entry
                      ))
                    }
                    className="mt-2 w-full rounded-xl border p-3 font-normal"
                  />
                </label>
              </div>

              <button onClick={() => saveEnquiry(item)} className="mt-4 rounded-full border border-purple-200 px-5 py-2 text-sm font-bold text-purple-800 hover:bg-purple-50">
                Save proposal update
              </button>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}