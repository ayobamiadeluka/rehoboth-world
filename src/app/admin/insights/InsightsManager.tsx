
"use client";

import { useEffect, useState } from "react";
import type { ReactNode } from "react";

type ArticleImage = {
  url: string;
  alt: string;
  caption: string;
};

type Article = {
  id: string;
  title: string;
  slug: string;
  status: string;
};

const emptyArticle = {
  id: "",
  title: "",
  slug: "",
  excerpt: "",
  content: "",
  cover_image_url: "",
  category: "",
  tags: "",
  author_name: "Rechobothworld",
  reading_time_minutes: "5",
  is_featured: false,
  seo_title: "",
  seo_description: "",
  scheduled_at: "",
  status: "draft",
  images: [] as ArticleImage[],
};

const inputClass =
  "w-full rounded-xl border border-[#e5dce9] bg-white px-4 py-3 text-sm font-normal text-[#321039] outline-none transition placeholder:text-gray-400 focus:border-[#8b6aa2] focus:ring-2 focus:ring-[#eadcf0]";

const sectionClass =
  "rounded-2xl border border-[#eee7f3] bg-white p-5 shadow-sm sm:p-7";

export default function InsightsManager() {
  const [form, setForm] = useState(emptyArticle);
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [uploading, setUploading] = useState(false);

  async function loadArticles() {
    setLoading(true);

    try {
      const response = await fetch("/api/admin/editorial", {
        cache: "no-store",
      });

      const result = await response.json();

      if (response.ok) {
        setArticles(result.items ?? []);
      } else {
        setMessage(result.error || "Could not load articles.");
      }
    } catch {
      setMessage("Unable to connect while loading articles.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadArticles();
  }, []);

  function update<K extends keyof typeof emptyArticle>(
    key: K,
    value: (typeof emptyArticle)[K]
  ) {
    setForm((previous) => ({ ...previous, [key]: value }));
  }

  async function editArticle(id: string) {
    try {
      const response = await fetch("/api/admin/editorial", {
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok) {
        setMessage(result.error || "Could not load article.");
        return;
      }

      const full = result.items?.find(
        (item: Record<string, unknown>) => item.id === id
      );

      if (!full) {
        setMessage("Article could not be found.");
        return;
      }

      setForm({
        ...emptyArticle,
        ...full,
        tags: Array.isArray(full.tags) ? full.tags.join(", ") : "",
        reading_time_minutes: String(full.reading_time_minutes || 5),
        scheduled_at: full.scheduled_at
          ? String(full.scheduled_at).slice(0, 16)
          : "",
        images: Array.isArray(full.images) ? full.images : [],
      });

      setMessage("Article loaded for editing.");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setMessage("Unable to load this article.");
    }
  }

  async function uploadImage(file: File, type: "cover" | "inline") {
    setUploading(true);
    setMessage("");

    try {
      const data = new FormData();
      data.append("file", file);

      const response = await fetch("/api/admin/editorial/media", {
        method: "POST",
        body: data,
      });

      const result = await response.json();

      if (!response.ok) {
        setMessage(result.error || "Image upload failed.");
        return;
      }

      if (type === "cover") {
        update("cover_image_url", result.url);
      } else {
        update("images", [
          ...form.images,
          { url: result.url, alt: "", caption: "" },
        ]);
      }

      setMessage("Image uploaded successfully.");
    } catch {
      setMessage("Unable to upload the image.");
    } finally {
      setUploading(false);
    }
  }

  async function saveArticle(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setMessage("");

    try {
      const payload = {
        ...form,
        tags: form.tags
          .split(",")
          .map((tag) => tag.trim())
          .filter(Boolean),
        reading_time_minutes: Number(form.reading_time_minutes) || 5,
        scheduled_at: form.scheduled_at
          ? new Date(form.scheduled_at).toISOString()
          : null,
      };

      const response = await fetch("/api/admin/editorial", {
        method: form.id ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (!response.ok) {
        setMessage(result.error || "Could not save article.");
      } else {
        setMessage("Article saved successfully.");
        setForm(emptyArticle);
        await loadArticles();
      }
    } catch {
      setMessage("Unable to save the article. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  async function archiveArticle(id: string) {
    if (!confirm("Archive this article? It will no longer appear publicly.")) {
      return;
    }

    try {
      const articleResponse = await fetch("/api/admin/editorial", {
        cache: "no-store",
      });

      const result = await articleResponse.json();

      const article = result.items?.find(
        (item: Record<string, unknown>) => item.id === id
      );

      if (!article) {
        setMessage("Article could not be found.");
        return;
      }

      const response = await fetch("/api/admin/editorial", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...article,
          tags: Array.isArray(article.tags) ? article.tags : [],
          status: "archived",
        }),
      });

      if (response.ok) {
        setMessage("Article archived.");
        await loadArticles();
      } else {
        const error = await response.json();
        setMessage(error.error || "Could not archive article.");
      }
    } catch {
      setMessage("Unable to archive this article.");
    }
  }

  async function deleteArticle(id: string) {
    if (!confirm("Permanently delete this article? This cannot be undone.")) {
      return;
    }

    try {
      const response = await fetch("/api/admin/editorial", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });

      if (response.ok) {
        setMessage("Article deleted.");

        if (form.id === id) {
          setForm(emptyArticle);
        }

        await loadArticles();
      } else {
        const result = await response.json();
        setMessage(result.error || "Could not delete article.");
      }
    } catch {
      setMessage("Unable to delete this article.");
    }
  }

  const publishedCount = articles.filter(
    (article) => article.status === "published"
  ).length;

  const draftCount = articles.filter(
    (article) => article.status === "draft"
  ).length;

  const archivedCount = articles.filter(
    (article) => article.status === "archived"
  ).length;

  return (
    <div className="space-y-7">
      {/* Editorial heading */}
      <section className="rounded-2xl border border-[#e5dce9] bg-white p-6 shadow-sm sm:p-8">
        <p className="text-xs font-black uppercase tracking-[0.2em] text-[#8b6aa2]">
          Rechobothworld / Content management
        </p>

        <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-black tracking-tight text-[#321039] sm:text-3xl">
              Editorial workspace
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-500">
              Create, edit and organise articles, manage publication status
              and prepare content for the Rechobothworld insights page.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setForm(emptyArticle);
              setMessage("");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className="rounded-xl bg-[#48144f] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#321039]"
          >
            + New article
          </button>
        </div>
      </section>

      {/* Article statistics */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total articles" value={articles.length} />
        <StatCard label="Published" value={publishedCount} />
        <StatCard label="Drafts" value={draftCount} />
        <StatCard label="Archived" value={archivedCount} />
      </section>

      {/* Main workspace */}
      <div className="grid items-start gap-7 xl:grid-cols-[minmax(0,1.6fr)_minmax(300px,.8fr)]">
        <div className="space-y-6">
          <form onSubmit={saveArticle} className="space-y-6">
            {/* Basic information */}
            <section className={sectionClass}>
              <SectionHeading
                number="01"
                title="Article information"
                description="Add the main details visitors will see on your insights page."
              />

              <div className="mt-6 space-y-5">
                <Field label="Article title" required>
                  <input
                    required
                    value={form.title}
                    onChange={(e) => update("title", e.target.value)}
                    className={inputClass}
                    placeholder="Enter a clear article title"
                  />
                </Field>

                <Field label="URL slug" required>
                  <input
                    required
                    value={form.slug}
                    onChange={(e) => update("slug", e.target.value)}
                    className={inputClass}
                    placeholder="example-article-title"
                  />
                  <p className="text-xs font-normal text-gray-400">
                    Used in the article web address.
                  </p>
                </Field>

                <Field label="Short introduction">
                  <textarea
                    value={form.excerpt}
                    onChange={(e) => update("excerpt", e.target.value)}
                    className={inputClass}
                    rows={3}
                    placeholder="Write a short introduction for article previews."
                  />
                </Field>

                <Field label="Article content" required>
                  <textarea
                    required
                    value={form.content}
                    onChange={(e) => update("content", e.target.value)}
                    className={`${inputClass} leading-7`}
                    rows={16}
                    placeholder="Write your complete article here. Separate paragraphs with a blank line."
                  />
                  <p className="text-xs font-normal text-gray-400">
                    Separate paragraphs with a blank line.
                  </p>
                </Field>
              </div>
            </section>

            {/* Media management */}
            <section className={sectionClass}>
              <SectionHeading
                number="02"
                title="Article media"
                description="Upload and manage the images associated with this article."
              />

              <div className="mt-6 space-y-5">
                <Field label="Cover image">
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    disabled={uploading}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) uploadImage(file, "cover");
                      e.currentTarget.value = "";
                    }}
                    className={inputClass}
                  />

                  {form.cover_image_url && (
                    <div className="mt-3 rounded-xl bg-[#f7f1f9] p-4">
                      <p className="break-all text-xs font-medium text-[#48144f]">
                        Cover image uploaded:
                      </p>
                      <p className="mt-1 break-all text-xs text-gray-500">
                        {form.cover_image_url}
                      </p>
                      <button
                        type="button"
                        onClick={() => update("cover_image_url", "")}
                        className="mt-3 text-xs font-bold text-red-600"
                      >
                        Remove cover image
                      </button>
                    </div>
                  )}
                </Field>

                <div className="border-t border-[#eee7f3]" />

                <Field label="Additional article images">
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    disabled={uploading}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) uploadImage(file, "inline");
                      e.currentTarget.value = "";
                    }}
                    className={inputClass}
                  />
                </Field>

                {form.images.length > 0 && (
                  <div className="space-y-4">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#8b6aa2]">
                      Uploaded images ({form.images.length})
                    </p>

                    {form.images.map((image, index) => (
                      <div
                        key={`${image.url}-${index}`}
                        className="rounded-xl border border-[#eee7f3] p-4"
                      >
                        <p className="text-sm font-bold text-[#321039]">
                          Image {index + 1}
                        </p>

                        <p className="mt-1 break-all text-xs text-gray-400">
                          {image.url}
                        </p>

                        <input
                          value={image.alt}
                          onChange={(e) =>
                            update(
                              "images",
                              form.images.map((item, i) =>
                                i === index
                                  ? { ...item, alt: e.target.value }
                                  : item
                              )
                            )
                          }
                          className={`${inputClass} mt-3`}
                          placeholder="Image description (alt text)"
                        />

                        <input
                          value={image.caption}
                          onChange={(e) =>
                            update(
                              "images",
                              form.images.map((item, i) =>
                                i === index
                                  ? { ...item, caption: e.target.value }
                                  : item
                              )
                            )
                          }
                          className={`${inputClass} mt-3`}
                          placeholder="Image caption"
                        />

                        <button
                          type="button"
                          onClick={() =>
                            update(
                              "images",
                              form.images.filter((_, i) => i !== index)
                            )
                          }
                          className="mt-3 text-xs font-bold text-red-600"
                        >
                          Remove image
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {uploading && (
                  <p className="rounded-lg bg-[#f7f1f9] p-3 text-sm text-[#48144f]">
                    Uploading image...
                  </p>
                )}
              </div>
            </section>

            {/* Article organisation */}
            <section className={sectionClass}>
              <SectionHeading
                number="03"
                title="Article organisation"
                description="Organise your content and provide information for readers."
              />

              <div className="mt-6 grid gap-5 sm:grid-cols-2">
                <Field label="Category">
                  <input
                    value={form.category}
                    onChange={(e) => update("category", e.target.value)}
                    className={inputClass}
                    placeholder="Business strategy"
                  />
                </Field>

                <Field label="Author name">
                  <input
                    value={form.author_name}
                    onChange={(e) => update("author_name", e.target.value)}
                    className={inputClass}
                  />
                </Field>

                <Field label="Tags (comma-separated)">
                  <input
                    value={form.tags}
                    onChange={(e) => update("tags", e.target.value)}
                    className={inputClass}
                    placeholder="Branding, Strategy, Growth"
                  />
                </Field>

                <Field label="Reading time (minutes)">
                  <input
                    type="number"
                    min="1"
                    max="180"
                    value={form.reading_time_minutes}
                    onChange={(e) =>
                      update("reading_time_minutes", e.target.value)
                    }
                    className={inputClass}
                  />
                </Field>
              </div>
            </section>

            {/* SEO settings */}
            <section className={sectionClass}>
              <SectionHeading
                number="04"
                title="Search engine settings"
                description="Control how this article is described in search results."
              />

              <div className="mt-6 space-y-5">
                <Field label="SEO title">
                  <input
                    value={form.seo_title}
                    onChange={(e) => update("seo_title", e.target.value)}
                    className={inputClass}
                    placeholder="Search engine title"
                  />
                </Field>

                <Field label="SEO description">
                  <textarea
                    value={form.seo_description}
                    onChange={(e) => update("seo_description", e.target.value)}
                    className={inputClass}
                    rows={3}
                    placeholder="Write a short description for search engines."
                  />
                </Field>
              </div>
            </section>

            {/* Publishing */}
            <section className={sectionClass}>
              <SectionHeading
                number="05"
                title="Publishing settings"
                description="Choose when and how your article should appear."
              />

              <div className="mt-6 space-y-5">
                <Field label="Publication status">
                  <select
                    value={form.status}
                    onChange={(e) => update("status", e.target.value)}
                    className={inputClass}
                  >
                    <option value="draft">Save as draft</option>
                    <option value="published">Published</option>
                    <option value="archived">Archived</option>
                  </select>
                </Field>

                <Field label="Schedule publication (optional)">
                  <input
                    type="datetime-local"
                    value={form.scheduled_at}
                    onChange={(e) => update("scheduled_at", e.target.value)}
                    className={inputClass}
                  />
                  <p className="text-xs font-normal text-gray-400">
                    Scheduled articles should remain hidden until their
                    publication time.
                  </p>
                </Field>

                <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-[#eee7f3] p-4 text-sm font-bold text-[#321039]">
                  <input
                    type="checkbox"
                    checked={form.is_featured}
                    onChange={(e) => update("is_featured", e.target.checked)}
                    className="h-4 w-4 accent-[#48144f]"
                  />
                  Feature this article
                </label>
              </div>
            </section>

            {/* Feedback */}
            {message && (
              <div
                role="status"
                className="rounded-xl border border-[#d9c9e0] bg-[#f7f1f9] p-4 text-sm font-medium text-[#48144f]"
              >
                {message}
              </div>
            )}

            {/* Form actions */}
            <section className="rounded-2xl border border-[#e5dce9] bg-white p-5 shadow-sm sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="font-bold text-[#321039]">
                    {form.id ? "Update this article" : "Ready to save?"}
                  </p>
                  <p className="mt-1 text-xs text-gray-500">
                    Check your article details before saving.
                  </p>
                </div>

                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setForm(emptyArticle);
                      setMessage("");
                    }}
                    className="rounded-xl border border-[#cbb3d3] px-5 py-3 text-sm font-bold text-[#48144f] transition hover:bg-[#f7f1f9]"
                  >
                    Clear form
                  </button>

                  <button
                    type="submit"
                    disabled={saving || uploading}
                    className="rounded-xl bg-[#48144f] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#321039] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {saving
                      ? "Saving..."
                      : form.id
                        ? "Update article"
                        : "Save article"}
                  </button>
                </div>
              </div>
            </section>
          </form>
        </div>

        {/* Article management panel */}
        <aside className="space-y-5 xl:sticky xl:top-6">
          <section className={sectionClass}>
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-black uppercase tracking-widest text-[#8b6aa2]">
                  Content library
                </p>
                <h2 className="mt-2 text-xl font-black text-[#321039]">
                  Existing articles
                </h2>
              </div>

              <span className="rounded-lg bg-[#f7f1f9] px-3 py-2 text-sm font-black text-[#48144f]">
                {articles.length}
              </span>
            </div>

            <p className="mt-2 text-sm leading-6 text-gray-500">
              Select an article to edit, archive or delete it.
            </p>

            <div className="mt-5 border-t border-[#eee7f3] pt-4">
              {loading ? (
                <p className="py-8 text-center text-sm text-gray-500">
                  Loading articles...
                </p>
              ) : articles.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#d9c9e0] p-7 text-center">
                  <p className="text-sm font-bold text-[#321039]">
                    No articles yet
                  </p>
                  <p className="mt-2 text-xs leading-5 text-gray-500">
                    Articles you create will appear here.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {articles.map((article) => (
                    <article
                      key={article.id}
                      className="rounded-xl border border-[#eee7f3] p-4 transition hover:border-[#cbb3d3]"
                    >
                      <h3 className="break-words text-sm font-bold leading-5 text-[#321039]">
                        {article.title}
                      </h3>

                      <p className="mt-2 break-all text-xs text-gray-400">
                        /{article.slug}
                      </p>

                      <div className="mt-3 flex items-center justify-between gap-2">
                        <StatusLabel status={article.status} />
                      </div>

                      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 border-t border-[#eee7f3] pt-3">
                        <button
                          type="button"
                          onClick={() => editArticle(article.id)}
                          className="text-xs font-bold text-[#48144f] hover:underline"
                        >
                          Edit
                        </button>

                        {article.status !== "archived" && (
                          <button
                            type="button"
                            onClick={() => archiveArticle(article.id)}
                            className="text-xs font-bold text-amber-700 hover:underline"
                          >
                            Archive
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => deleteArticle(article.id)}
                          className="text-xs font-bold text-red-600 hover:underline"
                        >
                          Delete
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={loadArticles}
              disabled={loading}
              className="mt-5 w-full rounded-xl border border-[#e5dce9] px-4 py-3 text-sm font-bold text-[#48144f] transition hover:bg-[#f7f1f9] disabled:opacity-50"
            >
              {loading ? "Refreshing..." : "Refresh article list"}
            </button>
          </section>
        </aside>
      </div>
    </div>
  );
}

function Field({
  label,
  required = false,
  children,
}: {
  label: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="block space-y-2">
      <label className="block text-sm font-bold text-[#321039]">
        {label}
        {required && <span className="ml-1 text-red-600">*</span>}
      </label>
      {children}
    </div>
  );
}

function SectionHeading({
  number,
  title,
  description,
}: {
  number: string;
  title: string;
  description: string;
}) {
  return (
    <div className="flex gap-4 border-b border-[#eee7f3] pb-5">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#f7f1f9] text-xs font-black text-[#48144f]">
        {number}
      </span>

      <div>
        <h3 className="text-lg font-black text-[#321039]">{title}</h3>
        <p className="mt-1 text-xs leading-5 text-gray-500">
          {description}
        </p>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
}: {
  label: string;
  value: number;
}) {
  return (
    <div className="rounded-2xl border border-[#eee7f3] bg-white p-5 shadow-sm">
      <p className="text-xs font-bold uppercase tracking-wider text-gray-500">
        {label}
      </p>
      <p className="mt-3 text-3xl font-black tabular-nums text-[#321039]">
        {value}
      </p>
    </div>
  );
}

function StatusLabel({ status }: { status: string }) {
  const styles: Record<string, string> = {
    published: "bg-green-50 text-green-700",
    draft: "bg-amber-50 text-amber-700",
    archived: "bg-gray-100 text-gray-600",
  };

  return (
    <span
      className={`rounded-full px-3 py-1 text-[11px] font-bold capitalize ${
        styles[status] || "bg-[#f7f1f9] text-[#48144f]"
      }`}
    >
      {status}
    </span>
  );
}
