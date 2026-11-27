
"use client";

import ArenaBuilder from "./ArenaBuilder";
import AssignmentManager from "./AssignmentManager";
import { useState } from "react";

type Course = {
  id: string;
  title: string;
  slug: string;
  short_description: string | null;
  description: string | null;
  thumbnail_url: string | null;
  price_kobo: number;
  access_duration_days: number;
  status: "draft" | "published" | "archived";
};

type Module = {
  id: string;
  title: string;
  description: string | null;
  position: number;
};

type Lesson = {
  id: string;
  title: string;
  content: string | null;
  youtube_url: string | null;
  position: number;
  is_preview: boolean;
};

const emptyCourse = {
  title: "",
  slug: "",
  short_description: "",
  description: "",
  thumbnail_url: "",
  price_kobo: "0",
  access_duration_days: "90"
};

export default function CourseManager({
  initialCourses
}: {
  initialCourses: Course[];
}) {
  const [courses, setCourses] = useState(initialCourses);
  const [courseForm, setCourseForm] = useState(emptyCourse);
  const [editingId, setEditingId] = useState("");
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [modules, setModules] = useState<Module[]>([]);
  const [selectedModule, setSelectedModule] = useState<Module | null>(null);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [moduleTitle, setModuleTitle] = useState("");
  const [moduleDescription, setModuleDescription] = useState("");
  const [lessonTitle, setLessonTitle] = useState("");
  const [lessonContent, setLessonContent] = useState("");
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [resources, setResources] = useState("[]");
  const [lessonPreview, setLessonPreview] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function api(url: string, method = "GET", body?: unknown) {
    const response = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      ...(body ? { body: JSON.stringify(body) } : {})
    });

    const result = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(result.error || "The request could not be completed.");
    }

    return result;
  }

  function startEdit(course: Course) {
    setEditingId(course.id);
    setCourseForm({
      title: course.title,
      slug: course.slug,
      short_description: course.short_description ?? "",
      description: course.description ?? "",
      thumbnail_url: course.thumbnail_url ?? "",
      price_kobo: String(course.price_kobo ?? 0),
      access_duration_days: String(course.access_duration_days ?? 90)
    });
    setMessage("Editing " + course.title);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function saveCourse(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");

    try {
      const body = {
        ...courseForm,
        price_kobo: Number(courseForm.price_kobo),
        access_duration_days: Number(courseForm.access_duration_days)
      };

      if (editingId) {
        await api("/api/admin/courses/" + editingId, "PATCH", body);
        setMessage("Course updated successfully.");
      } else {
        await api("/api/admin/courses", "POST", body);
        setMessage("Course created as a draft.");
      }

      const refreshed = await api("/api/admin/courses");
      setCourses(refreshed.courses ?? []);
      setCourseForm(emptyCourse);
      setEditingId("");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save course.");
    } finally {
      setBusy(false);
    }
  }

  async function changeStatus(course: Course, status: Course["status"]) {
    setBusy(true);
    setMessage("");

    try {
      await api("/api/admin/courses/" + course.id, "PATCH", { status });
      const refreshed = await api("/api/admin/courses");
      setCourses(refreshed.courses ?? []);

      if (selectedCourse?.id === course.id) {
        setSelectedCourse({ ...selectedCourse, status });
      }

      setMessage("Course status changed to " + status + ".");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Status update failed.");
    } finally {
      setBusy(false);
    }
  }

  async function openCourse(course: Course) {
    setSelectedCourse(course);
    setSelectedModule(null);
    setLessons([]);
    setMessage("Loading course modules...");

    try {
      const result = await api(
        "/api/admin/modules?courseId=" + encodeURIComponent(course.id)
      );

      setModules(result.modules ?? []);
      setMessage("Course content loaded.");
    } catch (error) {
      setModules([]);
      setMessage(error instanceof Error ? error.message : "Could not load modules.");
    }
  }

  async function createModule(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedCourse) return;

    setBusy(true);

    try {
      await api("/api/admin/modules", "POST", {
        course_id: selectedCourse.id,
        title: moduleTitle,
        description: moduleDescription,
        position: modules.length + 1
      });

      const result = await api(
        "/api/admin/modules?courseId=" + encodeURIComponent(selectedCourse.id)
      );

      setModules(result.modules ?? []);
      setModuleTitle("");
      setModuleDescription("");
      setMessage("Module added.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not create module.");
    } finally {
      setBusy(false);
    }
  }

  async function openModule(module: Module) {
    setSelectedModule(module);
    setMessage("Loading lessons...");

    try {
      const result = await api(
        "/api/admin/lessons?moduleId=" + encodeURIComponent(module.id)
      );

      setLessons(result.lessons ?? []);
      setMessage("Lessons loaded.");
    } catch (error) {
      setLessons([]);
      setMessage(error instanceof Error ? error.message : "Could not load lessons.");
    }
  }

  async function createLesson(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedModule) return;

    setBusy(true);

    try {
      let parsedResources: unknown;

      try {
        parsedResources = JSON.parse(resources);
      } catch {
        throw new Error("Resources must be valid JSON. Use [] if there are no resources.");
      }

      if (!Array.isArray(parsedResources)) {
        throw new Error("Resources must be a JSON array.");
      }

      await api("/api/admin/lessons", "POST", {
        module_id: selectedModule.id,
        title: lessonTitle,
        content: lessonContent,
        youtube_url: youtubeUrl,
        resources: parsedResources,
        position: lessons.length + 1,
        is_preview: lessonPreview
      });

      const result = await api(
        "/api/admin/lessons?moduleId=" + encodeURIComponent(selectedModule.id)
      );

      setLessons(result.lessons ?? []);
      setLessonTitle("");
      setLessonContent("");
      setYoutubeUrl("");
      setResources("[]");
      setLessonPreview(false);
      setMessage("Lesson added successfully.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not create lesson.");
    } finally {
      setBusy(false);
    }
  }

  const field =
    "w-full rounded-xl border border-[#eadcf0] bg-white px-4 py-3 text-sm outline-none focus:border-[#48144f]";

  const button =
    "rounded-xl bg-[#48144f] px-5 py-3 text-sm font-bold text-white disabled:opacity-50";

  const secondary =
    "rounded-xl border border-[#cbb3d3] px-4 py-2 text-sm font-bold text-[#321039]";

  return (
    <div className="space-y-8">
      {message && (
        <div
          role="status"
          className="rounded-xl border border-[#e7d9ef] bg-[#eadcf0] p-4 text-sm text-[#321039]"
        >
          {message}
        </div>
      )}

      <section className="rounded-2xl border border-[#eee7f3] bg-white p-6 shadow-sm">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-black uppercase tracking-widest text-[#8b6aa2]">
              Course studio
            </p>
            <h2 className="mt-1 text-2xl font-black text-[#321039]">
              {editingId ? "Edit course" : "Create a course"}
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              New courses are saved as drafts. Publish them when their content is ready.
            </p>
          </div>

          {editingId && (
            <button
              type="button"
              className={secondary}
              onClick={() => {
                setEditingId("");
                setCourseForm(emptyCourse);
                setMessage("");
              }}
            >
              Cancel editing
            </button>
          )}
        </div>

        <form onSubmit={saveCourse} className="grid gap-4 md:grid-cols-2">
          <label className="text-sm font-semibold text-gray-700">
            Course title
            <input
              className={field + " mt-2"}
              required
              maxLength={160}
              value={courseForm.title}
              onChange={e =>
                setCourseForm({ ...courseForm, title: e.target.value })
              }
            />
          </label>

          <label className="text-sm font-semibold text-gray-700">
            URL slug
            <input
              className={field + " mt-2"}
              required
              placeholder="digital-marketing"
              value={courseForm.slug}
              onChange={e =>
                setCourseForm({
                  ...courseForm,
                  slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-")
                })
              }
            />
          </label>

          <label className="text-sm font-semibold text-gray-700 md:col-span-2">
            Short description
            <input
              className={field + " mt-2"}
              maxLength={300}
              value={courseForm.short_description}
              onChange={e =>
                setCourseForm({ ...courseForm, short_description: e.target.value })
              }
            />
          </label>

          <label className="text-sm font-semibold text-gray-700 md:col-span-2">
            Full course description
            <textarea
              className={field + " mt-2 min-h-32"}
              rows={5}
              value={courseForm.description}
              onChange={e =>
                setCourseForm({ ...courseForm, description: e.target.value })
              }
            />
          </label>

          <label className="text-sm font-semibold text-gray-700 md:col-span-2">
            Thumbnail image URL
            <input
              className={field + " mt-2"}
              type="url"
              placeholder="https://..."
              value={courseForm.thumbnail_url}
              onChange={e =>
                setCourseForm({ ...courseForm, thumbnail_url: e.target.value })
              }
            />
          </label>

          <label className="text-sm font-semibold text-gray-700">
            Price in kobo
            <input
              className={field + " mt-2"}
              type="number"
              min="0"
              step="1"
              required
              value={courseForm.price_kobo}
              onChange={e =>
                setCourseForm({ ...courseForm, price_kobo: e.target.value })
              }
            />
            <span className="mt-1 block text-xs font-normal text-gray-500">
              Example: ₦5,000 = 500000 kobo. Enter 0 for free.
            </span>
          </label>

          <label className="text-sm font-semibold text-gray-700">
            Access duration (days)
            <input
              className={field + " mt-2"}
              type="number"
              min="1"
              max="3650"
              required
              value={courseForm.access_duration_days}
              onChange={e =>
                setCourseForm({
                  ...courseForm,
                  access_duration_days: e.target.value
                })
              }
            />
          </label>

          <div className="md:col-span-2">
            <button className={button} disabled={busy}>
              {busy
                ? "Saving..."
                : editingId
                  ? "Save course changes"
                  : "Create draft course"}
            </button>
          </div>
        </form>
      </section>

      <section className="rounded-2xl border border-[#eee7f3] bg-white p-6 shadow-sm">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-black uppercase tracking-widest text-[#8b6aa2]">
              Catalogue control
            </p>
            <h2 className="mt-1 text-2xl font-black text-[#321039]">
              All courses
            </h2>
          </div>
          <p className="text-sm text-gray-500">{courses.length} course(s)</p>
        </div>

        {courses.length === 0 ? (
          <p className="rounded-xl bg-gray-50 p-6 text-sm text-gray-500">
            No courses have been created yet.
          </p>
        ) : (
          <div className="space-y-3">
            {courses.map(course => (
              <article
                key={course.id}
                className="rounded-xl border border-[#eee7f3] p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <h3 className="font-bold text-[#321039]">{course.title}</h3>
                    <p className="mt-1 text-xs text-gray-500">
                      /{course.slug} · {course.access_duration_days} days
                    </p>
                    <span
                      className={
                        "mt-2 inline-flex rounded-full px-3 py-1 text-xs font-bold " +
                        (course.status === "published"
                          ? "bg-green-100 text-green-800"
                          : course.status === "archived"
                            ? "bg-gray-200 text-gray-700"
                            : "bg-amber-100 text-amber-800")
                      }
                    >
                      {course.status}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      className={secondary}
                      onClick={() => startEdit(course)}
                    >
                      Edit
                    </button>

                    <button
                      type="button"
                      className={secondary}
                      onClick={() => openCourse(course)}
                    >
                      Manage content
                    </button>

                    {course.status !== "published" ? (
                      <button
                        type="button"
                        className={button}
                        disabled={busy}
                        onClick={() => changeStatus(course, "published")}
                      >
                        Publish
                      </button>
                    ) : (
                      <button
                        type="button"
                        className={secondary}
                        disabled={busy}
                        onClick={() => changeStatus(course, "draft")}
                      >
                        Unpublish
                      </button>
                    )}

                    {course.status !== "archived" && (
                      <button
                        type="button"
                        className="rounded-xl border border-red-200 px-4 py-2 text-sm font-bold text-red-700"
                        disabled={busy}
                        onClick={() => changeStatus(course, "archived")}
                      >
                        Archive
                      </button>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {selectedCourse && (
        <section className="rounded-2xl border-2 border-[#d8c5e5] bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-black uppercase tracking-widest text-[#8b6aa2]">
                Content builder
              </p>
              <h2 className="mt-1 text-2xl font-black text-[#321039]">
                {selectedCourse.title}
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                Organise modules, add lessons, create assignments and review student work.
              </p>
            </div>

            <button
              className={secondary}
              onClick={() => {
                setSelectedCourse(null);
                setSelectedModule(null);
                setModules([]);
                setLessons([]);
              }}
            >
              Close builder
            </button>
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <div>
              <h3 className="font-bold text-[#321039]">
                Course modules ({modules.length})
              </h3>

              <div className="mt-3 space-y-2">
                {modules.map(module => (
                  <button
                    key={module.id}
                    type="button"
                    onClick={() => openModule(module)}
                    className={
                      "block w-full rounded-xl border p-4 text-left " +
                      (selectedModule?.id === module.id
                        ? "border-[#48144f] bg-[#eadcf0]"
                        : "border-gray-200")
                    }
                  >
                    <span className="font-bold">
                      {module.position}. {module.title}
                    </span>
                    {module.description && (
                      <span className="mt-1 block text-xs text-gray-500">
                        {module.description}
                      </span>
                    )}
                  </button>
                ))}

                {modules.length === 0 && (
                  <p className="rounded-xl bg-gray-50 p-4 text-sm text-gray-500">
                    No modules yet.
                  </p>
                )}
              </div>

              <form
                onSubmit={createModule}
                className="mt-5 space-y-3 rounded-xl bg-[#fefcff] p-4"
              >
                <h4 className="font-bold text-[#321039]">Add a module</h4>

                <input
                  className={field}
                  required
                  placeholder="Module title"
                  value={moduleTitle}
                  onChange={e => setModuleTitle(e.target.value)}
                />

                <textarea
                  className={field}
                  rows={3}
                  placeholder="Module description"
                  value={moduleDescription}
                  onChange={e => setModuleDescription(e.target.value)}
                />

                <button className={button} disabled={busy}>
                  Add module
                </button>
              </form>
            </div>

            <div>
              <h3 className="font-bold text-[#321039]">
                {selectedModule
                  ? "Lessons — " + selectedModule.title
                  : "Select a module"}
              </h3>

              {selectedModule ? (
                <>
                  <div className="mt-3 space-y-2">
                    {lessons.map(lesson => (
                      <article
                        key={lesson.id}
                        className="rounded-xl border border-gray-200 p-4"
                      >
                        <p className="font-bold text-[#321039]">
                          {lesson.position}. {lesson.title}
                        </p>

                        <div className="mt-2 flex flex-wrap gap-2 text-xs">
                          {lesson.is_preview && (
                            <span className="rounded-full bg-green-100 px-2 py-1 text-green-800">
                              Preview lesson
                            </span>
                          )}

                          {lesson.youtube_url && (
                            <span className="rounded-full bg-red-50 px-2 py-1 text-red-700">
                              YouTube attached
                            </span>
                          )}
                        </div>

                        <ArenaBuilder
                          lessonId={lesson.id}
                          lessonTitle={lesson.title}
                        />
                      </article>
                    ))}

                    {lessons.length === 0 && (
                      <p className="rounded-xl bg-gray-50 p-4 text-sm text-gray-500">
                        No lessons in this module yet.
                      </p>
                    )}
                  </div>

                  <form
                    onSubmit={createLesson}
                    className="mt-5 space-y-3 rounded-xl bg-[#fefcff] p-4"
                  >
                    <h4 className="font-bold text-[#321039]">Add a lesson</h4>

                    <input
                      className={field}
                      required
                      placeholder="Lesson title"
                      value={lessonTitle}
                      onChange={e => setLessonTitle(e.target.value)}
                    />

                    <textarea
                      className={field}
                      rows={5}
                      placeholder="Lesson text or learning notes"
                      value={lessonContent}
                      onChange={e => setLessonContent(e.target.value)}
                    />

                    <input
                      className={field}
                      type="url"
                      placeholder="YouTube video URL (optional)"
                      value={youtubeUrl}
                      onChange={e => setYoutubeUrl(e.target.value)}
                    />

                    <label className="block text-sm font-semibold text-gray-700">
                      Resources JSON array
                      <textarea
                        className={field + " mt-2 font-mono text-xs"}
                        rows={4}
                        value={resources}
                        onChange={e => setResources(e.target.value)}
                      />
                      <span className="mt-1 block text-xs font-normal text-gray-500">
                        Example:{" "}
                        <code>
                          {'[{"title":"Course notes","url":"https://example.com/notes.pdf"}]'}
                        </code>
                      </span>
                    </label>

                    <label className="flex items-center gap-2 text-sm font-semibold text-gray-700">
                      <input
                        type="checkbox"
                        checked={lessonPreview}
                        onChange={e => setLessonPreview(e.target.checked)}
                      />
                      Make this a free preview lesson
                    </label>

                    <button className={button} disabled={busy}>
                      Add lesson
                    </button>
                  </form>
                </>
              ) : (
                <p className="mt-3 rounded-xl bg-gray-50 p-5 text-sm text-gray-500">
                  Choose a module on the left to view and add its lessons.
                </p>
              )}
            </div>
          </div>

          {/* Assignment management */}
          <AssignmentManager courseId={selectedCourse.id} />
        </section>
      )}
    </div>
  );
}
