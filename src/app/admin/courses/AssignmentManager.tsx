
"use client";

import { useCallback, useEffect, useState } from "react";

type Assignment = {
  id: string;
  course_id: string;
  title: string;
  instructions: string | null;
  weight: number;
  due_at: string | null;
  is_published: boolean;
  created_at: string;
};

type Submission = {
  id: string;
  assignment_id: string;
  student_id: string;
  student_name: string;
  submission_url: string | null;
  submission_text: string | null;
  status: string;
  score: number | null;
  feedback: string | null;
  submitted_at: string;
};

type Props = {
  courseId: string;
};

function toLocalDateTime(value: string | null) {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  const offset = date.getTimezoneOffset() * 60000;

  return new Date(date.getTime() - offset)
    .toISOString()
    .slice(0, 16);
}

export default function AssignmentManager({ courseId }: Props) {
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);

  const [title, setTitle] = useState("");
  const [instructions, setInstructions] = useState("");
  const [weight, setWeight] = useState("100");
  const [dueAt, setDueAt] = useState("");
  const [isPublished, setIsPublished] = useState(true);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editInstructions, setEditInstructions] = useState("");
  const [editWeight, setEditWeight] = useState("100");
  const [editDueAt, setEditDueAt] = useState("");
  const [editPublished, setEditPublished] = useState(true);

  const [scores, setScores] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<Record<string, string>>({});

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  const loadAssignments = useCallback(async () => {
    setLoading(true);

    try {
      const response = await fetch(
        `/api/admin/assignments?courseId=${encodeURIComponent(courseId)}`,
        { cache: "no-store" }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Could not load assignments.");
      }

      setAssignments(data.items ?? []);
      setSubmissions(data.submissions ?? []);
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    void loadAssignments();
  }, [loadAssignments]);

  async function createAssignment(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();
    setSaving(true);
    setMessage("");

    try {
      const response = await fetch("/api/platform/assignments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          course_id: courseId,
          title,
          instructions,
          weight: Number(weight),
          due_at: dueAt ? new Date(dueAt).toISOString() : null,
          is_published: isPublished,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Could not create assignment.");
      }

      setTitle("");
      setInstructions("");
      setWeight("100");
      setDueAt("");
      setIsPublished(true);

      setMessage("Assignment created successfully.");
      await loadAssignments();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Something went wrong."
      );
    } finally {
      setSaving(false);
    }
  }

  function startEditing(assignment: Assignment) {
    setEditingId(assignment.id);
    setEditTitle(assignment.title);
    setEditInstructions(assignment.instructions ?? "");
    setEditWeight(String(assignment.weight));
    setEditDueAt(toLocalDateTime(assignment.due_at));
    setEditPublished(assignment.is_published);
    setMessage("");
  }

  function cancelEditing() {
    setEditingId(null);
    setEditTitle("");
    setEditInstructions("");
    setEditWeight("100");
    setEditDueAt("");
    setEditPublished(true);
  }

  async function saveAssignment(assignmentId: string) {
    if (!editTitle.trim()) {
      setMessage("Assignment title is required.");
      return;
    }

    const numericWeight = Number(editWeight);

    if (!Number.isFinite(numericWeight) || numericWeight <= 0) {
      setMessage("Assignment weight must be greater than zero.");
      return;
    }

    setSaving(true);
    setMessage("");

    try {
      const response = await fetch(
        `/api/admin/assignments/${encodeURIComponent(assignmentId)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: editTitle.trim(),
            instructions: editInstructions,
            weight: numericWeight,
            due_at: editDueAt
              ? new Date(editDueAt).toISOString()
              : null,
            is_published: editPublished,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Could not update assignment.");
      }

      cancelEditing();
      setMessage("Assignment updated successfully.");
      await loadAssignments();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Could not update assignment."
      );
    } finally {
      setSaving(false);
    }
  }

  async function deleteAssignment(assignment: Assignment) {
    const confirmed = window.confirm(
      `Delete "${assignment.title}"?\n\nThis will permanently delete the assignment and all student submissions attached to it. This action cannot be undone.`
    );

    if (!confirmed) return;

    setDeletingId(assignment.id);
    setMessage("");

    try {
      const response = await fetch(
        `/api/admin/assignments/${encodeURIComponent(assignment.id)}`,
        { method: "DELETE" }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Could not delete assignment.");
      }

      if (editingId === assignment.id) {
        cancelEditing();
      }

      setScores({});
      setFeedback({});
      setMessage("Assignment and associated submissions deleted.");
      await loadAssignments();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Could not delete assignment."
      );
    } finally {
      setDeletingId(null);
    }
  }

  async function gradeSubmission(submissionId: string) {
    const scoreValue = Number(scores[submissionId]);

    if (
      !Number.isFinite(scoreValue) ||
      scoreValue < 0 ||
      scoreValue > 100
    ) {
      setMessage("Enter a valid score between 0 and 100.");
      return;
    }

    setSaving(true);
    setMessage("");

    try {
      const response = await fetch("/api/platform/grade", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          submission_id: submissionId,
          score: scoreValue,
          feedback: feedback[submissionId] || "",
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Could not save grade.");
      }

      setMessage("Grade saved successfully.");
      await loadAssignments();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Something went wrong."
      );
    } finally {
      setSaving(false);
    }
  }

  const pendingCount = submissions.filter(
    (submission) => submission.status !== "graded"
  ).length;

  return (
    <section className="mt-10 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">
            Assignments & Projects
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Create assignments, update them and review student submissions.
          </p>
        </div>

        <div className="rounded-xl bg-purple-50 px-4 py-3 text-sm font-semibold text-purple-800">
          {pendingCount} awaiting grading
        </div>
      </div>

      {message && (
        <div className="mb-5 rounded-lg bg-gray-100 p-3 text-sm text-gray-700">
          {message}
        </div>
      )}

      <form
        onSubmit={createAssignment}
        className="mb-8 space-y-4 rounded-xl border border-gray-200 p-5"
      >
        <h3 className="text-lg font-bold text-gray-900">
          Create an assignment
        </h3>

        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">
            Assignment title
          </label>
          <input
            required
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="e.g. Branding Strategy Project"
            className="w-full rounded-lg border border-gray-300 p-3 text-sm"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">
            Instructions
          </label>
          <textarea
            value={instructions}
            onChange={(event) => setInstructions(event.target.value)}
            rows={4}
            placeholder="Explain what students should submit..."
            className="w-full rounded-lg border border-gray-300 p-3 text-sm"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Assignment weight
            </label>
            <input
              type="number"
              min="1"
              step="1"
              required
              value={weight}
              onChange={(event) => setWeight(event.target.value)}
              className="w-full rounded-lg border border-gray-300 p-3 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Submission deadline
            </label>
            <input
              type="datetime-local"
              value={dueAt}
              onChange={(event) => setDueAt(event.target.value)}
              className="w-full rounded-lg border border-gray-300 p-3 text-sm"
            />
          </div>
        </div>

        <label className="flex items-center gap-2 text-sm text-gray-700">
          <input
            type="checkbox"
            checked={isPublished}
            onChange={(event) => setIsPublished(event.target.checked)}
          />
          Publish assignment immediately
        </label>

        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-purple-700 px-5 py-3 text-sm font-semibold text-white hover:bg-purple-800 disabled:opacity-50"
        >
          {saving ? "Saving..." : "Create assignment"}
        </button>
      </form>

      <div>
        <h3 className="mb-4 text-lg font-bold text-gray-900">
          Assignment submissions
        </h3>

        {loading ? (
          <p className="text-sm text-gray-500">Loading assignments...</p>
        ) : assignments.length === 0 ? (
          <p className="rounded-lg bg-gray-50 p-5 text-sm text-gray-500">
            No assignments have been created for this course yet.
          </p>
        ) : (
          <div className="space-y-5">
            {assignments.map((assignment) => {
              const assignmentSubmissions = submissions.filter(
                (submission) => submission.assignment_id === assignment.id
              );

              const isEditing = editingId === assignment.id;

              return (
                <article
                  key={assignment.id}
                  className="rounded-xl border border-gray-200 p-5"
                >
                  {isEditing ? (
                    <div className="space-y-4 rounded-xl bg-purple-50/50 p-4">
                      <h4 className="font-bold text-gray-900">
                        Edit assignment
                      </h4>

                      <div>
                        <label className="mb-1 block text-sm font-medium text-gray-700">
                          Assignment title
                        </label>
                        <input
                          required
                          value={editTitle}
                          onChange={(event) =>
                            setEditTitle(event.target.value)
                          }
                          className="w-full rounded-lg border border-gray-300 bg-white p-3 text-sm"
                        />
                      </div>

                      <div>
                        <label className="mb-1 block text-sm font-medium text-gray-700">
                          Instructions
                        </label>
                        <textarea
                          value={editInstructions}
                          onChange={(event) =>
                            setEditInstructions(event.target.value)
                          }
                          rows={4}
                          className="w-full rounded-lg border border-gray-300 bg-white p-3 text-sm"
                        />
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <label className="mb-1 block text-sm font-medium text-gray-700">
                            Assignment weight
                          </label>
                          <input
                            type="number"
                            min="1"
                            step="1"
                            required
                            value={editWeight}
                            onChange={(event) =>
                              setEditWeight(event.target.value)
                            }
                            className="w-full rounded-lg border border-gray-300 bg-white p-3 text-sm"
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-sm font-medium text-gray-700">
                            Submission deadline
                          </label>
                          <input
                            type="datetime-local"
                            value={editDueAt}
                            onChange={(event) =>
                              setEditDueAt(event.target.value)
                            }
                            className="w-full rounded-lg border border-gray-300 bg-white p-3 text-sm"
                          />
                        </div>
                      </div>

                      <label className="flex items-center gap-2 text-sm text-gray-700">
                        <input
                          type="checkbox"
                          checked={editPublished}
                          onChange={(event) =>
                            setEditPublished(event.target.checked)
                          }
                        />
                        Published — visible to eligible students
                      </label>

                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => void saveAssignment(assignment.id)}
                          className="rounded-lg bg-purple-700 px-4 py-2 text-sm font-semibold text-white hover:bg-purple-800 disabled:opacity-50"
                        >
                          {saving ? "Saving..." : "Save Changes"}
                        </button>

                        <button
                          type="button"
                          disabled={saving}
                          onClick={cancelEditing}
                          className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-100 disabled:opacity-50"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <h4 className="font-bold text-gray-900">
                            {assignment.title}
                          </h4>
                          <p className="mt-1 text-sm text-gray-500">
                            {assignment.instructions ||
                              "No instructions provided."}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-semibold ${
                              assignment.is_published
                                ? "bg-green-100 text-green-800"
                                : "bg-gray-100 text-gray-600"
                            }`}
                          >
                            {assignment.is_published ? "Published" : "Draft"}
                          </span>

                          <button
                            type="button"
                            onClick={() => startEditing(assignment)}
                            disabled={saving || deletingId !== null}
                            className="rounded-lg border border-purple-200 px-3 py-2 text-xs font-semibold text-purple-700 hover:bg-purple-50 disabled:opacity-50"
                          >
                            Edit
                          </button>

                          <button
                            type="button"
                            onClick={() => void deleteAssignment(assignment)}
                            disabled={deletingId !== null || saving}
                            className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                          >
                            {deletingId === assignment.id
                              ? "Deleting..."
                              : "Delete"}
                          </button>
                        </div>
                      </div>

                      <p className="mt-3 text-xs text-gray-500">
                        Weight: {assignment.weight}
                        {assignment.due_at &&
                          ` · Due ${new Date(
                            assignment.due_at
                          ).toLocaleString()}`}
                      </p>
                    </>
                  )}

                  <div className="mt-5 space-y-4">
                    {assignmentSubmissions.length === 0 ? (
                      <p className="text-sm text-gray-500">
                        No student submissions yet.
                      </p>
                    ) : (
                      assignmentSubmissions.map((submission) => (
                        <div
                          key={submission.id}
                          className="rounded-lg bg-gray-50 p-4"
                        >
                          <div className="flex flex-wrap justify-between gap-2">
                            <strong className="text-sm text-gray-900">
                              {submission.student_name}
                            </strong>
                            <span className="text-xs text-gray-500">
                              {submission.status}
                            </span>
                          </div>

                          {submission.submission_text && (
                            <p className="mt-3 whitespace-pre-wrap text-sm text-gray-700">
                              {submission.submission_text}
                            </p>
                          )}

                          {submission.submission_url && (
                            <a
                              href={submission.submission_url}
                              target="_blank"
                              rel="noreferrer"
                              className="mt-3 inline-block text-sm font-semibold text-purple-700 underline"
                            >
                              Open submitted project
                            </a>
                          )}

                          <p className="mt-2 text-xs text-gray-400">
                            Submitted{" "}
                            {new Date(
                              submission.submitted_at
                            ).toLocaleString()}
                          </p>

                          <div className="mt-4 grid gap-3 sm:grid-cols-2">
                            <input
                              type="number"
                              min="0"
                              max="100"
                              placeholder="Score (0–100)"
                              value={
                                scores[submission.id] ??
                                (submission.score?.toString() ?? "")
                              }
                              onChange={(event) =>
                                setScores((previous) => ({
                                  ...previous,
                                  [submission.id]: event.target.value,
                                }))
                              }
                              className="rounded-lg border border-gray-300 p-3 text-sm"
                            />

                            <input
                              placeholder="Feedback for student"
                              value={
                                feedback[submission.id] ??
                                (submission.feedback ?? "")
                              }
                              onChange={(event) =>
                                setFeedback((previous) => ({
                                  ...previous,
                                  [submission.id]: event.target.value,
                                }))
                              }
                              className="rounded-lg border border-gray-300 p-3 text-sm"
                            />
                          </div>

                          <button
                            type="button"
                            disabled={
                              saving ||
                              (scores[submission.id] === undefined &&
                                submission.score === null) ||
                              Number(
                                scores[submission.id] ?? submission.score
                              ) < 0 ||
                              Number(
                                scores[submission.id] ?? submission.score
                              ) > 100
                            }
                            onClick={() =>
                              void gradeSubmission(submission.id)
                            }
                            className="mt-3 rounded-lg bg-purple-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                          >
                            Save grade
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
