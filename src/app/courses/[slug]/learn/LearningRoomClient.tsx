"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { LessonArena } from "./LessonArena";

type Lesson = {
  id: string;
  module_id: string;
  title: string;
  content: string | null;
  youtube_url: string | null;
  resources: unknown;
  position: number;
};

type CourseModule = {
  id: string;
  title: string;
  description: string | null;
  position: number;
};

type Progress = {
  lesson_id: string;
  completed_at: string | null;
  last_viewed_at: string | null;
};

export function LearningRoomClient({
  courseTitle,
  modules,
  lessons,
  initialProgress,
  initialLessonId,
}: {
  courseTitle: string;
  modules: CourseModule[];
  lessons: Lesson[];
  initialProgress: Progress[];
  initialLessonId: string | null;
}) {
  const [progress, setProgress] = useState(initialProgress);
  const [activeId, setActiveId] = useState(initialLessonId || lessons[0]?.id || "");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const orderedLessons = useMemo(() => {
    const moduleOrder = new Map(modules.map((item, index) => [item.id, item.position ?? index]));
    return [...lessons].sort((a, b) =>
      (moduleOrder.get(a.module_id) ?? 0) - (moduleOrder.get(b.module_id) ?? 0) ||
      a.position - b.position
    );
  }, [lessons, modules]);

  const completedIds = useMemo(
    () => new Set(progress.filter((item) => !!item.completed_at).map((item) => item.lesson_id)),
    [progress]
  );
  const completedCount = completedIds.size;
  const percent = orderedLessons.length ? Math.round((completedCount / orderedLessons.length) * 100) : 0;
  const firstIncompleteIndex = orderedLessons.findIndex((lesson) => !completedIds.has(lesson.id));
  const activeRequestedIndex = orderedLessons.findIndex((lesson) => lesson.id === activeId);
  const requestedUnlocked = activeRequestedIndex >= 0 &&
    orderedLessons.slice(0, activeRequestedIndex).every((lesson) => completedIds.has(lesson.id));
  const activeLesson = requestedUnlocked
    ? orderedLessons[activeRequestedIndex]
    : orderedLessons[firstIncompleteIndex] || orderedLessons[0];
  const activeIndex = activeLesson ? orderedLessons.findIndex((lesson) => lesson.id === activeLesson.id) : -1;

  const saveView = useCallback(async (lessonId: string) => {
    setSaving(true);
    setMessage("");
    try {
      const response = await fetch("/api/lesson-progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lessonId, action: "view" }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Lesson activity could not be saved.");
      setProgress((current) => {
        const next = current.filter((item) => item.lesson_id !== lessonId);
        return [...next, result.progress];
      });
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Lesson activity could not be saved.");
    } finally {
      setSaving(false);
    }
  }, []);

  useEffect(() => {
    if (activeLesson?.id) void saveView(activeLesson.id);
  }, [activeLesson?.id, saveView]);

  function chooseLesson(id: string) {
    const index = orderedLessons.findIndex((lesson) => lesson.id === id);
    if (index < 0 || !orderedLessons.slice(0, index).every((lesson) => completedIds.has(lesson.id))) {
      setMessage("Pass the previous lesson Arena to unlock this lesson.");
      return;
    }
    setActiveId(id);
    setMessage("");
  }

  function updateProgress(saved: Progress) {
    setProgress((current) => {
      const next = current.filter((item) => item.lesson_id !== saved.lesson_id);
      return [...next, saved];
    });
  }

  const moduleForActive = modules.find((item) => item.id === activeLesson?.module_id);
  const activeCompleted = !!activeLesson && completedIds.has(activeLesson.id);

  return (
    <div className="rw-classroom">
      <section className="rw-classroom-hero">
        <p className="rw-eyebrow">YOUR LEARNING ROOM</p>
        <h1>{courseTitle}</h1>
        <p>Continue at your own pace. Complete each lesson Arena to unlock the next lesson.</p>
        <div className="rw-progress-summary">
          <div className="rw-progress-copy">
            <strong>Course progress</strong>
            <span>{completedCount} of {orderedLessons.length} lessons completed · {percent}%</span>
          </div>
          <div className="rw-progress-track" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
            <span style={{ width: `${percent}%` }} />
          </div>
        </div>
      </section>

      {!orderedLessons.length ? (
        <section className="rw-classroom-empty">
          <h2>Course content is being prepared</h2>
          <p>Your enrolment is active. Lessons will appear here when they are added by the course team.</p>
        </section>
      ) : (
        <div className="rw-classroom-layout">
          <aside className="rw-lesson-sidebar">
            <h2>Course lessons</h2>
            {modules.map((module, moduleIndex) => {
              const moduleLessons = orderedLessons.filter((lesson) => lesson.module_id === module.id);
              const moduleDone = moduleLessons.filter((lesson) => completedIds.has(lesson.id)).length;
              return (
                <section className="rw-lesson-module" key={module.id}>
                  <div className="rw-module-heading">
                    <span>MODULE {moduleIndex + 1}</span>
                    <small>{moduleDone}/{moduleLessons.length}</small>
                  </div>
                  <h3>{module.title}</h3>
                  {moduleLessons.map((lesson, lessonIndex) => {
                    const isDone = completedIds.has(lesson.id);
                    const index = orderedLessons.findIndex((item) => item.id === lesson.id);
                    const unlocked = orderedLessons.slice(0, index).every((item) => completedIds.has(item.id));
                    return (
                      <button
                        className={`rw-lesson-nav ${activeLesson?.id === lesson.id ? "is-current" : ""}`}
                        key={lesson.id}
                        type="button"
                        disabled={!unlocked}
                        onClick={() => chooseLesson(lesson.id)}
                        title={!unlocked ? "Pass the previous lesson Arena to unlock" : lesson.title}
                      >
                        <span className={`rw-lesson-check ${isDone ? "is-done" : ""}`}>{isDone ? "✓" : `${lessonIndex + 1}`}</span>
                        <span>{lesson.title}</span>
                        {!unlocked && <span aria-hidden="true">🔒</span>}
                      </button>
                    );
                  })}
                </section>
              );
            })}
          </aside>

          <section className="rw-lesson-content">
            {activeLesson && (
              <>
                <p className="rw-eyebrow">{moduleForActive?.title || "COURSE LESSON"}</p>
                <h2>{activeLesson.title}</h2>
                {activeLesson.content && <div className="rw-lesson-text">{activeLesson.content}</div>}
                {activeLesson.youtube_url && (
                  <a className="rw-video-link" href={activeLesson.youtube_url} target="_blank" rel="noreferrer">
                    Watch lesson video
                  </a>
                )}
                {Array.isArray(activeLesson.resources) && activeLesson.resources.length > 0 && (
                  <div className="rw-resources">
                    <h3>Learning resources</h3>
                    <ul>
                      {activeLesson.resources.map((resource, index) => {
                        if (resource && typeof resource === "object" && "url" in resource) {
                          const item = resource as { url?: unknown; title?: unknown };
                          if (typeof item.url === "string") {
                            return <li key={index}><a href={item.url} target="_blank" rel="noreferrer">{typeof item.title === "string" ? item.title : "Open resource"}</a></li>;
                          }
                        }
                        return <li key={index}>{String(resource)}</li>;
                      })}
                    </ul>
                  </div>
                )}

                <LessonArena lessonId={activeLesson.id} onPassed={updateProgress} />

                <div className="rw-lesson-actions">
                  <div className="rw-lesson-paging">
                    <button type="button" disabled={activeIndex <= 0 || saving}
                      onClick={() => chooseLesson(orderedLessons[activeIndex - 1].id)}>Previous lesson</button>
                    <button type="button"
                      disabled={!activeCompleted || activeIndex < 0 || activeIndex >= orderedLessons.length - 1 || saving}
                      onClick={() => chooseLesson(orderedLessons[activeIndex + 1].id)}>
                      {activeIndex >= orderedLessons.length - 1 ? "Course complete" : "Next lesson"}
                    </button>
                  </div>
                </div>
                {message && <p className="rw-progress-message" role="status">{message}</p>}
              </>
            )}
          </section>
        </div>
      )}
      <a className="rw-classroom-back" href="/dashboard">← Back to dashboard</a>
    </div>
  );
}
