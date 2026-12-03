/**
 * The visitor's quiz results as chat context: the Novari type, goals, and the options worth
 * discussing. Built from the latest saved result for members, or recomputed from a finished quiz
 * in this tab for visitors. Never includes the raw answers, and nothing here is stored.
 */
import { desc, eq } from "drizzle-orm";
import type { PublicProduct } from "@/lib/catalog/public";
import type { Database } from "@/lib/catalog/query";
import { quizResults } from "@/lib/db/schema";
import { toQuizProduct } from "@/lib/quiz/products";
import { goalLabel } from "@/lib/quiz/questions";
import { quizAnswersSchema } from "@/lib/quiz/schema";
import { scoreQuiz } from "@/lib/quiz/score";
import { novariType, typeFromSlug } from "@/lib/quiz/type";

export type QuizContext = {
  typeTitle: string | null;
  goals: string[];
  matches: { slug: string; reason: string }[];
  baselineLab: string | null;
};

/** From quiz answers the browser sent. Recomputed here, so nothing from the browser is trusted as results. */
export function quizFromAnswers(raw: unknown, products: PublicProduct[]): QuizContext | null {
  const parsed = quizAnswersSchema.safeParse(raw);
  if (!parsed.success) return null;
  const out = scoreQuiz(parsed.data, products.map(toQuizProduct));
  return {
    typeTitle: novariType(parsed.data).title,
    goals: out.goalTags.map(goalLabel),
    matches: out.results.map(({ slug, reason }) => ({ slug, reason })),
    baselineLab: out.baselineLab,
  };
}

/** A member's latest saved quiz result. */
export async function savedQuiz(database: Database, userId: string): Promise<QuizContext | null> {
  const [row] = await database
    .select({ goalTags: quizResults.goalTags, results: quizResults.results, baselineLab: quizResults.baselineLab, profile: quizResults.profile })
    .from(quizResults)
    .where(eq(quizResults.userId, userId))
    .orderBy(desc(quizResults.createdAt))
    .limit(1);
  if (!row) return null;
  return {
    typeTitle: row.profile ? (typeFromSlug(row.profile.type)?.title ?? null) : null,
    goals: row.goalTags.map(goalLabel),
    matches: row.results,
    baselineLab: row.baselineLab,
  };
}

/** Questions about the visitor's own quiz, results, matches or type. */
export const asksAboutQuiz = (q: string) =>
  /\b(my|the)\s+(quiz|results?|matches|type|options)\b|\bquiz\b|\bwhat did i get\b|\bmy novari type\b/i.test(q);
