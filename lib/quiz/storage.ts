"use client";

import type { QuizAnswers } from "./questions";

/** Quiz answers live in this tab's sessionStorage until the end. Nothing is sent until the visitor saves. */
const KEY = "novari_quiz_v2";

export type StoredQuiz = { answers: Partial<QuizAnswers>; step: number; done?: boolean; savedEmail?: string };

export function loadQuiz(): StoredQuiz | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as StoredQuiz) : null;
  } catch {
    return null;
  }
}

/** Raw stored string: a stable snapshot for useSyncExternalStore. */
export function loadQuizRaw(): string | null {
  try {
    return sessionStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function storeQuiz(q: StoredQuiz) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(q));
  } catch {
    // Private mode or storage blocked: the quiz still works in memory.
  }
}

export function clearQuiz() {
  try {
    sessionStorage.removeItem(KEY);
  } catch {}
}

export function isComplete(a: Partial<QuizAnswers>): a is QuizAnswers {
  return !!(
    a.state && a.age && a.sex && a.goals?.length && a.primaryGoal && a.focus && a.activity && a.sleepHours && a.stress &&
    a.forms?.length && a.labsRecent && a.tried?.length && a.priorities?.length && a.timeline
  );
}
