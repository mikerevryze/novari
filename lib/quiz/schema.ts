import { z } from "zod";
import { US_STATES } from "@/lib/states";
import { ACTIVITY, AGE_RANGES, FORM_PREFS, GOALS, LABS_RECENT, SEXES, TRIED, type QuizAnswers } from "./questions";

const ids = <T extends readonly { id: string }[]>(opts: T) => z.enum(opts.map((o) => o.id) as [T[number]["id"], ...T[number]["id"][]]);

/** Server-side validation of quiz answers. Results are always recomputed on the server from these. */
export const quizAnswersSchema = z.object({
  state: z.enum(US_STATES.map((s) => s.code) as [string, ...string[]]),
  age: ids(AGE_RANGES),
  sex: ids(SEXES),
  goal: ids(GOALS),
  secondaryGoal: z.union([ids(GOALS), z.literal("none")]),
  activity: ids(ACTIVITY),
  formPref: ids(FORM_PREFS),
  labsRecent: ids(LABS_RECENT),
  tried: z.array(ids(TRIED)).min(1).max(TRIED.length),
}) satisfies z.ZodType<QuizAnswers>;

export const saveQuizSchema = z.object({
  answers: quizAnswersSchema,
  email: z.string().trim().toLowerCase().email().max(254),
  marketingOptIn: z.boolean(),
});
