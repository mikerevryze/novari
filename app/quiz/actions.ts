"use server";

import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { signIn } from "@/auth";
import { getProducts } from "@/lib/catalog/repo";
import { and, ne } from "drizzle-orm";
import { db } from "@/lib/db";
import { quizResults, users } from "@/lib/db/schema";
import { parseUtmCookie, sanitizeStudioCode } from "@/lib/intake";
import { toQuizProduct } from "@/lib/quiz/products";
import { saveQuizSchema } from "@/lib/quiz/schema";
import { SMS_CONSENT_VERSION } from "@/lib/sms/copy";
import { normalizePhone } from "@/lib/sms/parse";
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
    const field = parsed.error.issues[0]?.path[0];
    if (field === "email") return { ok: false, error: "Enter a valid email address." };
    if (field === "phone") return { ok: false, error: "Enter a 10-digit US mobile number." };
    return { ok: false, error: "Something went wrong. Please retake the quiz." };
  }
  const { answers, email, marketingOptIn } = parsed.data;
  const phone = normalizePhone(parsed.data.phone);
  if (!phone) return { ok: false, error: "Enter a 10-digit US mobile number." };

  // Never trust results from the browser: recompute from the answers.
  const outcome = scoreQuiz(answers, (await getProducts()).map(toQuizProduct));

  const jar = await cookies();
  const studio = sanitizeStudioCode(jar.get(STUDIO_COOKIE)?.value);
  const utm = parseUtmCookie(jar.get(UTM_COOKIE)?.value);

  const d = db();
  const [existing] = await d.select({ id: users.id, phone: users.phone }).from(users).where(eq(users.email, email));
  // A number can belong to one account only.
  const [other] = await d
    .select({ id: users.id })
    .from(users)
    .where(existing ? and(eq(users.phone, phone), ne(users.id, existing.id)) : eq(users.phone, phone));
  if (other) return { ok: false, error: "That number is already on another account. Use a different number." };
  // Consent is recorded when a number is added or changed: the consent text sits next to the field.
  const consent = existing?.phone === phone ? {} : { smsConsentAt: new Date(), smsConsentVersion: SMS_CONSENT_VERSION };
  let userId = existing?.id;
  if (userId) {
    await d
      .update(users)
      .set({ state: answers.state, phone, ...consent, ...(marketingOptIn ? { marketingOptIn: true } : {}) })
      .where(eq(users.id, userId));
  } else {
    const [created] = await d.insert(users).values({ email, phone, ...consent, state: answers.state, marketingOptIn }).returning({ id: users.id });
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
