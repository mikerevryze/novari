"use server";

import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { signIn } from "@/auth";
import { getProducts } from "@/lib/catalog/repo";
import { db } from "@/lib/db";
import { quizResults, users } from "@/lib/db/schema";
import { parseUtmCookie, sanitizeStudioCode } from "@/lib/intake";
import { toQuizProduct } from "@/lib/quiz/products";
import { saveQuizSchema } from "@/lib/quiz/schema";
import { scoreQuiz } from "@/lib/quiz/score";
import { novariType } from "@/lib/quiz/type";
import { STUDIO_COOKIE, UTM_COOKIE } from "@/lib/states";

export type SaveQuizState = { ok: true; email: string } | { ok: false; error: string };

/**
 * Saves quiz results to an account and sends a magic link.
 * Stores goal tags, the result list, the Novari type and plan preferences. Never the health answers.
 */
export async function saveQuizResults(input: unknown): Promise<SaveQuizState> {
  const parsed = saveQuizSchema.safeParse(input);
  if (!parsed.success) {
    const emailIssue = parsed.error.issues.some((i) => i.path[0] === "email");
    return { ok: false, error: emailIssue ? "Enter a valid email address." : "Something went wrong. Please retake the quiz." };
  }
  const { answers, email, marketingOptIn } = parsed.data;

  // Never trust results from the browser: recompute from the answers.
  const outcome = scoreQuiz(answers, (await getProducts()).map(toQuizProduct));

  const jar = await cookies();
  const studio = sanitizeStudioCode(jar.get(STUDIO_COOKIE)?.value);
  const utm = parseUtmCookie(jar.get(UTM_COOKIE)?.value);

  const d = db();
  const [existing] = await d.select({ id: users.id }).from(users).where(eq(users.email, email));
  let userId = existing?.id;
  if (userId) {
    await d
      .update(users)
      .set({ state: answers.state, ...(marketingOptIn ? { marketingOptIn: true } : {}) })
      .where(eq(users.id, userId));
  } else {
    const [created] = await d.insert(users).values({ email, state: answers.state, marketingOptIn }).returning({ id: users.id });
    userId = created.id;
  }

  await d.insert(quizResults).values({
    userId,
    goalTags: outcome.goalTags,
    results: outcome.results.map(({ slug, reason }) => ({ slug, reason })),
    baselineLab: outcome.baselineLab,
    profile: { type: novariType(answers).slug, timeline: answers.timeline, priorities: answers.priorities },
    state: answers.state,
    studio,
    utm: Object.keys(utm).length ? utm : null,
  });

  try {
    await signIn("nodemailer", { email, redirect: false, redirectTo: "/quiz/results?saved=1" });
  } catch (e) {
    console.error("magic link failed", e);
    return { ok: false, error: "We saved your results but could not send the email. Try again in a minute." };
  }
  return { ok: true, email };
}
