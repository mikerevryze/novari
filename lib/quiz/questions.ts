/**
 * Quiz questions. 9 screens, one question each. No medical history, conditions or medications:
 * those belong to the telehealth platform's clinical intake.
 */
export const GOALS = [
  { id: "recovery", label: "Recovery", hint: "Bounce back from training sooner" },
  { id: "sleep", label: "Sleep", hint: "Fall asleep sooner, wake up rested" },
  { id: "energy", label: "Energy", hint: "Steady energy and focus all day" },
  { id: "longevity", label: "Longevity", hint: "Invest in the decade ahead" },
  { id: "weight", label: "Weight", hint: "Lose weight and keep it off" },
  { id: "hormones", label: "Hormones", hint: "Feel like yourself again" },
  { id: "sexual_health", label: "Sexual health", hint: "Desire and performance" },
  { id: "hair", label: "Hair", hint: "Keep and regrow hair" },
] as const;

export type GoalId = (typeof GOALS)[number]["id"];

export const AGE_RANGES = [
  { id: "18_29", label: "18 to 29" },
  { id: "30_39", label: "30 to 39" },
  { id: "40_49", label: "40 to 49" },
  { id: "50_59", label: "50 to 59" },
  { id: "60_plus", label: "60 or older" },
] as const;

export const SEXES = [
  { id: "male", label: "Male" },
  { id: "female", label: "Female" },
  { id: "unspecified", label: "Prefer not to say" },
] as const;

export const ACTIVITY = [
  { id: "most_days", label: "5 or more days a week" },
  { id: "3_4", label: "3 to 4 days a week" },
  { id: "1_2", label: "1 to 2 days a week" },
  { id: "rarely", label: "Rarely, for now" },
] as const;

export const FORM_PREFS = [
  { id: "any", label: "Any form works for me", hint: "Injections, tablets, creams or sprays" },
  { id: "no_injections", label: "No injections", hint: "Tablets, creams, sprays or drops" },
  { id: "oral_only", label: "Only something I swallow or dissolve", hint: "Tablets, capsules or drops" },
] as const;

export const LABS_RECENT = [
  { id: "yes", label: "Yes, in the last 12 months" },
  { id: "no", label: "No" },
  { id: "not_sure", label: "Not sure" },
] as const;

export const TRIED = [
  { id: "glp1", label: "A weight program with weekly injections" },
  { id: "peptides", label: "Peptides" },
  { id: "hormones", label: "Hormone therapy" },
  { id: "sexual_health", label: "Sexual health prescriptions" },
  { id: "none", label: "None of these" },
] as const;

type Ids<T extends readonly { id: string }[]> = T[number]["id"];

export type QuizAnswers = {
  state: string;
  age: Ids<typeof AGE_RANGES>;
  sex: Ids<typeof SEXES>;
  goal: GoalId;
  secondaryGoal: GoalId | "none";
  activity: Ids<typeof ACTIVITY>;
  formPref: Ids<typeof FORM_PREFS>;
  labsRecent: Ids<typeof LABS_RECENT>;
  tried: Ids<typeof TRIED>[];
};

export type QuestionId = keyof QuizAnswers;

export type Question = {
  id: QuestionId;
  title: string;
  help?: string;
  kind: "state" | "single" | "multi";
  options?: readonly { id: string; label: string; hint?: string }[];
};

export const QUESTIONS: Question[] = [
  { id: "state", kind: "state", title: "Where do you live?", help: "Availability varies by state." },
  { id: "age", kind: "single", title: "How old are you?", help: "You need to be 18 or older.", options: AGE_RANGES },
  { id: "sex", kind: "single", title: "What was your sex at birth?", help: "Some options differ for men and women.", options: SEXES },
  { id: "goal", kind: "single", title: "What do you want most right now?", options: GOALS },
  { id: "secondaryGoal", kind: "single", title: "Anything else on your list?", options: [...GOALS, { id: "none", label: "That's it" }] },
  { id: "activity", kind: "single", title: "How often do you train or work out?", options: ACTIVITY },
  { id: "formPref", kind: "single", title: "How do you like to take things?", options: FORM_PREFS },
  { id: "labsRecent", kind: "single", title: "Have you had blood work in the last 12 months?", options: LABS_RECENT },
  { id: "tried", kind: "multi", title: "What have you tried before?", help: "Pick all that apply.", options: TRIED },
];

export const goalLabel = (id: string) => GOALS.find((g) => g.id === id)?.label ?? id;
