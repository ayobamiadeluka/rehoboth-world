
"use client";

import { useState } from "react";
import ConsultancyEnquiriesManager from "./ConsultancyEnquiriesManager";

type FocusArea = {
  title: string;
  description: string;
  image_url?: string;
};

type ConsultancyContent = {
  founder_name?: string | null;
  founder_title?: string | null;
  headline?: string | null;
  introduction?: string | null;
  philosophy?: string | null;
  approach?: string | null;
  vision?: string | null;
  portrait_url?: string | null;
  banner_image_url?: string | null;
  cta_heading?: string | null;
  cta_text?: string | null;
  focus_areas?: FocusArea[] | null;
};

const fields = [
  ["founder_name", "Founder name"],
  ["founder_title", "Founder title"],
  ["headline", "Page headline"],
  ["introduction", "Introduction"],
  ["philosophy", "Founder philosophy"],
  ["approach", "Consultancy approach"],
  ["vision", "Vision"],
  ["portrait_url", "Founder portrait image URL"],
  ["banner_image_url", "Banner image URL"],
  ["cta_heading", "Enquiry heading"],
  ["cta_text", "Enquiry description"],
] as const;

export default function ConsultancyManager({
  initialContent,
}: {
  initialContent: ConsultancyContent | null;
}) {
  const [content, setContent] = useState<ConsultancyContent>(
    initialContent || {}
  );

  const [focusAreas, setFocusAreas] = useState<FocusArea[]>(
    initialContent?.focus_areas || []
  );

  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState("");
  const [message, setMessage] = useState("");

  function updateField(field: string, value: string) {
    setContent((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  async function uploadImage(
    event: React.ChangeEvent<HTMLInputElement>,
    field: "portrait_url" | "banner_image_url"
  ) {
    const file = event.target.files?.[0];

    if (!file) return;

    setUploading(field);
    setMessage("");

    try {
      const form = new FormData();
      form.append("file", file);

      const response = await fetch("/api/admin/insights/upload", {
        method: "POST",
        body: form,
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Upload failed.");
      }

      updateField(field, result.url);

      setMessage(
        "Image uploaded. Save your changes to publish the URL."
      );
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Image upload failed."
      );
    } finally {
      setUploading("");
      event.target.value = "";
    }
  }

  async function save() {
    setSaving(true);
    setMessage("");

    try {
      const response = await fetch("/api/admin/consultancy", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...content,
          focus_areas: focusAreas,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Save failed.");
      }

      setContent(result.item);
      setFocusAreas(result.item.focus_areas || []);

      setMessage("Consultancy content saved successfully.");
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong."
      );
    } finally {
      setSaving(false);
    }
  }

  function addFocusArea() {
    setFocusAreas((previous) => [
      ...previous,
      {
        title: "",
        description: "",
        image_url: "",
      },
    ]);
  }

  function updateFocusArea(
    index: number,
    field: keyof FocusArea,
    value: string
  ) {
    setFocusAreas((previous) =>
      previous.map((area, i) =>
        i === index
          ? {
              ...area,
              [field]: value,
            }
          : area
      )
    );
  }

  function removeFocusArea(index: number) {
    setFocusAreas((previous) =>
      previous.filter((_, i) => i !== index)
    );
  }

  return (
    <div className="space-y-8">

      {/* FOUNDER INFORMATION */}
      <section className="rounded-2xl bg-white p-6 shadow-sm">
        <h2 className="mb-5 text-xl font-bold text-[#321039]">
          Founder and page information
        </h2>

        <div className="grid gap-5 md:grid-cols-2">
          {fields.map(([field, label]) => (
            <label
              key={field}
              className={`block ${
                [
                  "introduction",
                  "philosophy",
                  "approach",
                  "vision",
                  "cta_text",
                ].includes(field)
                  ? "md:col-span-2"
                  : ""
              }`}
            >
              <span className="mb-2 block text-sm font-semibold text-gray-700">
                {label}
              </span>

              {[
                "introduction",
                "philosophy",
                "approach",
                "vision",
                "cta_text",
              ].includes(field) ? (
                <textarea
                  rows={5}
                  value={content[field] || ""}
                  onChange={(event) =>
                    updateField(field, event.target.value)
                  }
                  className="w-full rounded-xl border border-gray-200 p-3 outline-none focus:border-purple-500"
                />
              ) : (
                <input
                  value={content[field] || ""}
                  onChange={(event) =>
                    updateField(field, event.target.value)
                  }
                  className="w-full rounded-xl border border-gray-200 p-3 outline-none focus:border-purple-500"
                />
              )}
            </label>
          ))}
        </div>

        {/* IMAGE UPLOADS */}
        <div className="mt-6 grid gap-5 md:grid-cols-2">
          {(
            [
              ["portrait_url", "Upload founder portrait"],
              ["banner_image_url", "Upload consultancy banner"],
            ] as const
          ).map(([field, label]) => (
            <div key={field}>
              <label className="block text-sm font-semibold text-gray-700">
                {label}
              </label>

              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={(event) => uploadImage(event, field)}
                className="mt-2 block w-full text-sm"
              />

              {uploading === field && (
                <p className="mt-2 text-sm text-purple-700">
                  Uploading image...
                </p>
              )}

              {content[field] && (
                <img
                  src={content[field] || ""}
                  alt={label}
                  className="mt-3 h-32 w-full rounded-xl object-cover"
                />
              )}
            </div>
          ))}
        </div>
      </section>

      {/* FOCUS AREAS */}
      <section className="rounded-2xl bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-[#321039]">
              Consultancy focus areas
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Add, edit or remove the areas displayed on the public page.
            </p>
          </div>

          <button
            type="button"
            onClick={addFocusArea}
            className="rounded-lg bg-[#321039] px-4 py-2 text-sm font-bold text-white"
          >
            Add focus area
          </button>
        </div>

        <div className="mt-6 space-y-5">
          {focusAreas.map((area, index) => (
            <div
              key={index}
              className="rounded-xl border border-gray-200 p-4"
            >
              <div className="flex justify-between gap-3">
                <h3 className="font-bold text-[#321039]">
                  Focus area {index + 1}
                </h3>

                <button
                  type="button"
                  onClick={() => removeFocusArea(index)}
                  className="text-sm font-semibold text-red-600"
                >
                  Remove
                </button>
              </div>

              <input
                placeholder="Focus area title"
                value={area.title}
                onChange={(event) =>
                  updateFocusArea(
                    index,
                    "title",
                    event.target.value
                  )
                }
                className="mt-4 w-full rounded-lg border border-gray-200 p-3"
              />

              <textarea
                rows={3}
                placeholder="Describe this focus area"
                value={area.description}
                onChange={(event) =>
                  updateFocusArea(
                    index,
                    "description",
                    event.target.value
                  )
                }
                className="mt-3 w-full rounded-lg border border-gray-200 p-3"
              />

              <input
                placeholder="Image URL (optional)"
                value={area.image_url || ""}
                onChange={(event) =>
                  updateFocusArea(
                    index,
                    "image_url",
                    event.target.value
                  )
                }
                className="mt-3 w-full rounded-lg border border-gray-200 p-3"
              />
            </div>
          ))}

          {focusAreas.length === 0 && (
            <p className="text-sm text-gray-500">
              No focus areas added yet.
            </p>
          )}
        </div>
      </section>

      {/* SAVE CONTENT */}
      <div className="sticky bottom-4 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-gray-200 bg-white p-4 shadow-lg">
        <p className="text-sm text-gray-600">{message}</p>

        <button
          type="button"
          onClick={save}
          disabled={saving || uploading !== ""}
          className="rounded-xl bg-[#ff790f] px-7 py-3 font-bold text-[#321039] disabled:opacity-50"
        >
          {saving ? "Saving..." : "Save consultancy content"}
        </button>
      </div>

      {/* CONSULTANCY ENQUIRIES INBOX */}
      <ConsultancyEnquiriesManager />

    </div>
  );
}
