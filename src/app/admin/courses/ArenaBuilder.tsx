"use client";

import { useState } from "react";

type ArenaQuestion = {
  id?: string;
  prompt: string;
  options: string[];
  correct_option_index: number;
  explanation?: string | null;
};

const blankQuestion = (): ArenaQuestion => ({
  prompt: "",
  options: ["", "", "", ""],
  correct_option_index: 0,
  explanation: "",
});

export default function ArenaBuilder({
  lessonId,
  lessonTitle,
}: {
  lessonId: string;
  lessonTitle: string;
}) {
  const [title, setTitle] = useState(`${lessonTitle} Arena`);
  const [questions, setQuestions] = useState<ArenaQuestion[]>(Array.from({ length: 5 }, blankQuestion));
  const [published, setPublished] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [expanded, setExpanded] = useState(false);

  async function loadArena() {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(`/api/admin/arenas?lessonId=${encodeURIComponent(lessonId)}`);
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not load Arena.");
      if (result.assessment) {
        setTitle(result.assessment.title);
        setPublished(Boolean(result.assessment.is_published));
      }
      if (Array.isArray(result.questions) && result.questions.length === 5) {
        setQuestions(result.questions.map((item: ArenaQuestion) => ({
          prompt: item.prompt,
          options: item.options,
          correct_option_index: item.correct_option_index,
          explanation: item.explanation || "",
        })));
      }
      setExpanded(true);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not load Arena.");
    } finally {
      setBusy(false);
    }
  }

  function updateQuestion(index: number, patch: Partial<ArenaQuestion>) {
    setQuestions((current) => current.map((item, i) => i === index ? { ...item, ...patch } : item));
  }

  function updateOption(questionIndex: number, optionIndex: number, value: string) {
    setQuestions((current) => current.map((item, i) => {
      if (i !== questionIndex) return item;
      const options = [...item.options];
      options[optionIndex] = value;
      return { ...item, options };
    }));
  }

  async function saveArena(publish: boolean) {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/admin/arenas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lessonId,
          title,
          questions: questions.map((item) => ({
            prompt: item.prompt,
            options: item.options,
            correctOptionIndex: item.correct_option_index,
            explanation: item.explanation || "",
          })),
          isPublished: publish,
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not save Arena.");
      setPublished(publish);
      setMessage(publish ? "Arena saved and published." : "Arena saved as a draft.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save Arena.");
    } finally {
      setBusy(false);
    }
  }

  const field = "mt-1 w-full rounded-lg border border-[#eadcf0] bg-white px-3 py-2 text-sm outline-none focus:border-[#48144f]";

  return (
    <div className="mt-3 rounded-xl border border-[#cbb3d3] bg-[#fefcff] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-bold text-[#321039]">Lesson Arena</p>
          <p className="text-xs text-gray-500">Five questions · four options each · 70% pass mark · unlimited retries</p>
        </div>
        <button type="button" onClick={() => expanded ? setExpanded(false) : void loadArena()}
          className="rounded-lg border border-[#cbb3d3] px-3 py-2 text-xs font-bold text-[#321039]" disabled={busy}>
          {expanded ? "Close Arena editor" : "Configure Arena"}
        </button>
      </div>

      {expanded && (
        <div className="mt-4 space-y-4">
          <label className="block text-sm font-semibold text-gray-700">
            Arena title
            <input className={field} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={160} />
          </label>

          {questions.map((question, index) => (
            <section key={index} className="rounded-lg border border-gray-200 bg-white p-4">
              <h4 className="font-bold text-[#321039]">Question {index + 1}</h4>
              <label className="mt-2 block text-sm font-semibold text-gray-700">
                Question text
                <textarea className={field} rows={2} value={question.prompt}
                  onChange={(e) => updateQuestion(index, { prompt: e.target.value })} />
              </label>

              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {question.options.map((option, optionIndex) => (
                  <label key={optionIndex} className="text-xs font-semibold text-gray-600">
                    Option {String.fromCharCode(65 + optionIndex)}
                    <input className={field} value={option}
                      onChange={(e) => updateOption(index, optionIndex, e.target.value)} />
                  </label>
                ))}
              </div>

              <label className="mt-3 block text-sm font-semibold text-gray-700">
                Correct option
                <select className={field} value={question.correct_option_index}
                  onChange={(e) => updateQuestion(index, { correct_option_index: Number(e.target.value) })}>
                  {[0, 1, 2, 3].map((value) => (
                    <option key={value} value={value}>Option {String.fromCharCode(65 + value)}</option>
                  ))}
                </select>
              </label>

              <label className="mt-3 block text-sm font-semibold text-gray-700">
                Explanation (optional)
                <textarea className={field} rows={2} value={question.explanation || ""}
                  onChange={(e) => updateQuestion(index, { explanation: e.target.value })} />
              </label>
            </section>
          ))}

          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={busy} onClick={() => void saveArena(false)}
              className="rounded-lg border border-[#cbb3d3] px-4 py-2 text-sm font-bold text-[#321039]">
              Save draft
            </button>
            <button type="button" disabled={busy} onClick={() => void saveArena(true)}
              className="rounded-lg bg-[#48144f] px-4 py-2 text-sm font-bold text-white">
              Publish Arena
            </button>
            {published && <span className="self-center text-xs font-bold text-green-700">Published</span>}
          </div>
        </div>
      )}

      {message && <p className="mt-3 text-sm text-[#321039]" role="status">{message}</p>}
    </div>
  );
}
