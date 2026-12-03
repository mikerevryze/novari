import { z } from "zod";
import { US_STATES } from "@/lib/states";
import {
  ACTIVITY, AGE_RANGES, FOCUS, FORMS, GOALS, LABS_RECENT, MAX_GOALS, MAX_PRIORITIES, PRIORITIES, SEXES, SLEEP_HOURS, STRESS, TIMELINE, TRIED,
  type QuizAnswers,
} from "./questions";

const ids = <T extends readonly { id: string }[]>(opts: T) => z.enum(opts.map((o) => o.id) as [T[number]["id"], ...T[number]["id"][]]);
const unique = <T>(xs: T[]) => new Set(xs).size === xs.length;

/** Server-side validation of quiz answers. Results are always recomputed on the server from these. */
export const quizAnswersSchema = z
  .object({
    state: z.enum(US_STATES.map((s) => s.code) as [string, ...string[]]),
    age: ids(AGE_RANGES),
    sex: ids(SEXES),
    goals: z.array(ids(GOALS)).min(1).max(MAX_GOALS).refine(unique),
    primaryGoal: ids(GOALS),
    focus: z.array(z.string().max(20)).max(4),
    activity: ids(ACTIVITY),
    sleepHours: ids(SLEEP_HOURS),
    stress: ids(STRESS),
    forms: z.array(ids(FORMS)).min(1).max(FORMS.length).refine(unique),
    labsRecent: ids(LABS_RECENT),
    tried: z.array(ids(TRIED)).min(1).max(TRIED.length).refine(unique),
    priorities: z.array(ids(PRIORITIES)).min(1).max(MAX_PRIORITIES).refine(unique),
    timeline: ids(TIMELINE),
  })
  .refine((a) => a.goals.includes(a.primaryGoal), { path: ["primaryGoal"] })
  .refine((a) => a.focus.every((f) => FOCUS[a.primaryGoal].some((o) => o.id === f)), { path: ["focus"] }) satisfies z.ZodType<QuizAnswers>;

export const saveQuizSchema = z.object({
  answers: quizAnswersSchema,
  email: z.string().trim().toLowerCase().email().max(254),
  phone: z.string().trim().min(1).max(30),
  marketingOptIn: z.boolean(),
});
