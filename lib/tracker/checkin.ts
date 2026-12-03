import { z } from "zod";

export const SCORES = [
  { key: "energy", label: "Energy", low: "Drained", high: "Energized" },
  { key: "sleepQuality", label: "Sleep", low: "Poor", high: "Great" },
  { key: "recovery", label: "Recovery", low: "Beat up", high: "Fresh" },
  { key: "mood", label: "Mood", low: "Low", high: "Great" },
  { key: "soreness", label: "Soreness", low: "None", high: "Very sore" },
] as const;

export type ScoreKey = (typeof SCORES)[number]["key"];
export type Scores = Record<ScoreKey, number>;

const score = z.coerce.number().int().min(1).max(5);
export const scoresSchema = z.object({ energy: score, sleepQuality: score, recovery: score, mood: score, soreness: score });

/** Extra questions on the 30-day check-in. */
export const DAY30_QUESTIONS = [
  { key: "changes", label: "What changed most in the last 30 days?" },
  { key: "sideEffects", label: "Anything you want your provider to know about how you've felt?" },
  { key: "questions", label: "Questions for your provider" },
] as const;
