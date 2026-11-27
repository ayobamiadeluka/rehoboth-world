"use client";

import { useEffect, useState } from "react";

type Question = {
  id: string;
  prompt: string;
  options: string[];
  position: number;
};

type ArenaData = {
  configured: boolean;
  published: boolean;
  assessmentId?: string;
  title?: string;
  passMark?: number;
  passed: boolean;
  questions: Question[];
  attempts?: Array<{ score: number | null; submitted_at: string | null }>;
};

type Progress = {
  lesson_id: string;
  completed_at: string | null;
  last_viewed_at: string | null;
};

export function LessonArena({
  lessonId,
  onPassed,
}: {
  lessonId: string;
  onPassed: (progress: Progress) => void;
}) {
  const [arena, setArena] = useState<ArenaData | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [score, setScore] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    setArena(null);
    setAnswers({});
    setScore(null);
    setMessage("");

    async function load() {
      try {
        const response = await fetch(`/api/arena?lessonId=${encodeURIComponent(lessonId)}`);
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Could not load the Arena.");
        if (!cancelled) setArena(result as ArenaData);
      } catch (error) {
        if (!cancelled) setMessage(error instanceof Error ? error.message : "Could not load the Arena.");
      }
    }

    void load();
    return () => { cancelled = true; };
  }, [lessonId]);

  async function submit() {
    if (!arena?.assessmentId || arena.questions.length !== 5) return;
    if (Object.keys(answers).length !== 5) {
      setMessage("Answer all five questions before submitting.");
      return;
    }

    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/arena/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ assessmentId: arena.assessmentId, answers }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Arena submission failed.");

      const result = payload.result as { score: number; passed: boolean; pass_mark: number };
      setScore(Number(result.score));
      setArena((current) => current ? { ...current, passed: Boolean(result.passed) } : current);

      if (result.passed) {
        const progressResponse = await fetch("/api/lesson-progress", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ lessonId, action: "view" }),
        });
        const progressPayload = await progressResponse.json();
        if (!progressResponse.ok) throw new Error(progressPayload.error || "Passed, but progress could not refresh. Reload the page.");
        onPassed(progressPayload.progress as Progress);
        setMessage(`Passed! Your score is ${Number(result.score)}%. The next lesson is now unlocked.`);
      } else {
        setMessage(`You scored ${Number(result.score)}%. You need ${Number(result.pass_mark)}% to pass. You can try again.`);
        setAnswers({});
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Arena submission failed.");
    } finally {
      setBusy(false);
    }
  }

  if (!arena) return <section className="mt-8 rounded-2xl border border-[#eadcf0] bg-white p-5">Loading lesson Arena...</section>;

  if (!arena.configured || !arena.published) {
    return (
      <section className="mt-8 rounded-2xl border border-amber-200 bg-amber-50 p-5">
        <h3 className="text-lg font-black text-[#321039]">Lesson Arena</h3>
        <p className="mt-2 text-sm text-gray-700">
          {arena.configured ? "The course team has not published this Arena yet." : "The course team has not created this lesson's Arena yet."}
          {" "}You can continue reviewing this lesson, but the next lesson unlocks after the Arena is published and passed.
        </p>
      </section>
    );
  }

  if (arena.passed) {
    return (
      <section className="mt-8 rounded-2xl border border-green-200 bg-green-50 p-5">
        <h3 className="text-lg font-black text-green-900">Arena passed</h3>
        <p className="mt-1 text-sm text-green-800">You have already passed this lesson assessment. The next lesson is unlocked.</p>
      </section>
    );
  }

  return (
    <section className="mt-8 rounded-2xl border border-[#d8c5e5] bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-black uppercase tracking-widest text-[#8b6aa2]">Compulsory lesson assessment</p>
          <h3 className="mt-1 text-xl font-black text-[#321039]">{arena.title || "Lesson Arena"}</h3>
          <p className="mt-1 text-sm text-gray-500">Five questions · Pass mark: {arena.passMark ?? 70}% · Unlimited retries</p>
        </div>
        <span className="rounded-full bg-[#eadcf0] px-3 py-1 text-xs font-bold text-[#321039]">
          {arena.questions.length}/5 questions
        </span>
      </div>

      <div className="mt-5 space-y-4">
        {arena.questions.map((question, index) => (
          <fieldset key={question.id} className="rounded-xl border border-gray-200 p-4">
            <legend className="px-1 text-sm font-bold text-[#321039]">
              {index + 1}. {question.prompt}
            </legend>
            <div className="mt-2 grid gap-2">
              {question.options.map((option, optionIndex) => (
                <label key={optionIndex} className="flex cursor-pointer items-center gap-3 rounded-lg border border-gray-100 p-3 text-sm hover:bg-[#fefcff]">
                  <input
                    type="radio"
                    name={`arena-${question.id}`}
                    checked={answers[question.id] === optionIndex}
                    onChange={() => setAnswers((current) => ({ ...current, [question.id]: optionIndex }))}
                  />
                  <span>{option}</span>
                </label>
              ))}
            </div>
          </fieldset>
        ))}
      </div>

      <button type="button" disabled={busy || arena.questions.length !== 5}
        onClick={() => void submit()}
        className="mt-5 rounded-xl bg-[#48144f] px-5 py-3 text-sm font-bold text-white disabled:opacity-50">
        {busy ? "Submitting..." : "Submit Arena"}
      </button>

      {score !== null && <p className="mt-3 text-sm font-bold text-[#321039]">Latest score: {score}%</p>}
      {message && <p className="mt-3 text-sm text-[#321039]" role="status">{message}</p>}
    </section>
  );
}
