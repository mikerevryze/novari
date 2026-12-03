/**
 * Quiz questions. One tap per screen where possible. No medical history, conditions or
 * medications: those belong to the telehealth platform's clinical intake.
 */
export const GOALS = [
  { id: "recovery", label: "Recovery", hint: "Bounce back from training faster" },
  { id: "sleep", label: "Sleep", hint: "Fall asleep easier, wake up rested" },
  { id: "energy", label: "Energy", hint: "Steady fuel and focus all day" },
  { id: "longevity", label: "Longevity", hint: "Play the long game" },
  { id: "weight", label: "Weight", hint: "Lose it and keep it off" },
  { id: "hormones", label: "Hormones", hint: "Feel like yourself again" },
  { id: "sexual_health", label: "Sexual health", hint: "Desire and performance" },
  { id: "hair", label: "Hair", hint: "Keep it and grow it back" },
] as const;

export type GoalId = (typeof GOALS)[number]["id"];
export const MAX_GOALS = 3;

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

/** What gets in the way, asked about the top goal only. Lifestyle wording, not symptoms or diagnoses. */
export const FOCUS: Record<GoalId, readonly { id: string; label: string }[]> = {
  recovery: [
    { id: "soreness", label: "I stay sore for days" },
    { id: "nagging", label: "A nagging tweak that won't quit" },
    { id: "joints", label: "Stiff joints" },
    { id: "volume", label: "I want to train harder, more often" },
  ],
  sleep: [
    { id: "falling", label: "Falling asleep takes forever" },
    { id: "waking", label: "I wake up in the night" },
    { id: "groggy", label: "I wake up tired anyway" },
    { id: "schedule", label: "My schedule is all over the place" },
  ],
  energy: [
    { id: "crash", label: "The afternoon crash" },
    { id: "fog", label: "Brain fog" },
    { id: "drive", label: "Low drive to get stuff done" },
    { id: "workouts", label: "Nothing left for workouts" },
  ],
  longevity: [
    { id: "ahead", label: "Getting ahead of aging" },
    { id: "sharp", label: "Staying sharp" },
    { id: "skin", label: "Skin and how I look" },
    { id: "bounce", label: "Bouncing back like I used to" },
  ],
  weight: [
    { id: "cravings", label: "Cravings and snacking" },
    { id: "plateau", label: "I've hit a plateau" },
    { id: "regain", label: "It keeps coming back" },
    { id: "start", label: "I don't know where to start" },
  ],
  hormones: [
    { id: "energy", label: "Energy isn't what it was" },
    { id: "mood", label: "Mood is up and down" },
    { id: "body", label: "Harder to build muscle or lose fat" },
    { id: "drive", label: "Lower drive" },
  ],
  sexual_health: [
    { id: "desire", label: "Desire" },
    { id: "performance", label: "Performance" },
    { id: "confidence", label: "Confidence" },
    { id: "spark", label: "Getting the spark back" },
  ],
  hair: [
    { id: "thinning", label: "Thinning on top" },
    { id: "hairline", label: "Hairline moving back" },
    { id: "shedding", label: "More shedding than usual" },
    { id: "ahead", label: "Just staying ahead of it" },
  ],
};

export const ACTIVITY = [
  { id: "most_days", label: "5+ days a week", hint: "It's basically my personality" },
  { id: "3_4", label: "3 to 4 days a week", hint: "Pretty consistent" },
  { id: "1_2", label: "1 to 2 days a week", hint: "When life allows" },
  { id: "rarely", label: "Rarely, for now", hint: "No judgment" },
] as const;

export const SLEEP_HOURS = [
  { id: "under_6", label: "Under 6 hours" },
  { id: "6_7", label: "6 to 7 hours" },
  { id: "7_8", label: "7 to 8 hours" },
  { id: "8_plus", label: "8 or more" },
] as const;

export const STRESS = [
  { id: "low", label: "Pretty chill", hint: "Most days are fine" },
  { id: "medium", label: "Manageable", hint: "Busy, but I've got it" },
  { id: "high", label: "Through the roof", hint: "Running hot most days" },
] as const;

/** Ways of taking something. Each option is a different form, so people pick every one they're fine with. */
export const FORMS = [
  { id: "injection", label: "Small at-home injections", hint: "A tiny needle, usually once a day or week" },
  { id: "swallow", label: "Tablets or capsules", hint: "Swallow with water" },
  { id: "under_tongue", label: "Drops or melts", hint: "Dissolve under the tongue" },
  { id: "topical", label: "Creams or patches", hint: "On the skin" },
  { id: "nasal", label: "Nasal sprays", hint: "A quick spray" },
] as const;

export const LABS_RECENT = [
  { id: "yes", label: "Yes, in the last 12 months" },
  { id: "no", label: "Nope" },
  { id: "not_sure", label: "Honestly not sure" },
] as const;

export const TRIED = [
  { id: "glp1", label: "A weight program with weekly shots" },
  { id: "peptides", label: "Peptides" },
  { id: "hormones", label: "Hormone therapy" },
  { id: "sexual_health", label: "Sexual health prescriptions" },
  { id: "none", label: "None of these, I'm new here" },
] as const;

export const PRIORITIES = [
  { id: "results", label: "Seeing results" },
  { id: "simple", label: "A simple routine" },
  { id: "price", label: "Price" },
  { id: "support", label: "Real support from a provider" },
  { id: "research", label: "The research behind it" },
] as const;
export const MAX_PRIORITIES = 2;

export const TIMELINE = [
  { id: "now", label: "Ready now", hint: "Let's go" },
  { id: "month", label: "In the next month or so" },
  { id: "browsing", label: "Just looking around" },
] as const;

type Ids<T extends readonly { id: string }[]> = T[number]["id"];
export type FormChoice = Ids<typeof FORMS>;

export type QuizAnswers = {
  state: string;
  age: Ids<typeof AGE_RANGES>;
  sex: Ids<typeof SEXES>;
  /** 1 to 3 goals. */
  goals: GoalId[];
  /** The goal that matters most. Asked only when more than one goal is picked. */
  primaryGoal: GoalId;
  /** What gets in the way of the top goal (ids from FOCUS[primaryGoal]). May be empty. */
  focus: string[];
  activity: Ids<typeof ACTIVITY>;
  sleepHours: Ids<typeof SLEEP_HOURS>;
  stress: Ids<typeof STRESS>;
  forms: FormChoice[];
  labsRecent: Ids<typeof LABS_RECENT>;
  tried: Ids<typeof TRIED>[];
  priorities: Ids<typeof PRIORITIES>[];
  timeline: Ids<typeof TIMELINE>;
};

export type QuestionId = keyof QuizAnswers;

export type Option = { id: string; label: string; hint?: string };

export type Question = {
  id: QuestionId;
  /** Small mono label above the question. */
  kicker: string;
  title: string;
  help?: string;
  kind: "state" | "single" | "multi";
  /** Options for this question, which can depend on earlier answers. */
  options?: (a: Partial<QuizAnswers>) => readonly Option[];
  /** Grid of tiles instead of a list. */
  grid?: boolean;
  min?: number;
  max?: number;
  /** Option that clears the others when picked. */
  exclusive?: string;
  /** Skip this screen for these answers. */
  skip?: (a: Partial<QuizAnswers>) => boolean;
};

export const goalLabel = (id: string) => GOALS.find((g) => g.id === id)?.label ?? id;

export const QUESTIONS: Question[] = [
  { id: "state", kicker: "Basics", kind: "state", title: "First things first. Where are you?", help: "What's available depends on your state." },
  { id: "age", kicker: "Basics", kind: "single", title: "How many laps around the sun?", help: "You need to be 18 or older.", options: () => AGE_RANGES },
  { id: "sex", kicker: "Basics", kind: "single", title: "Sex at birth?", help: "Some options are different for men and women.", options: () => SEXES },
  {
    id: "goals",
    kicker: "Goals",
    kind: "multi",
    grid: true,
    min: 1,
    max: MAX_GOALS,
    title: "What do you want to level up?",
    help: `Pick up to ${MAX_GOALS}.`,
    options: () => GOALS,
  },
  {
    id: "primaryGoal",
    kicker: "Goals",
    kind: "single",
    title: "If you could only fix one?",
    options: (a) => GOALS.filter((g) => a.goals?.includes(g.id)),
    skip: (a) => (a.goals?.length ?? 0) < 2,
  },
  {
    id: "focus",
    kicker: "Goals",
    kind: "multi",
    min: 0,
    title: "What's getting in the way?",
    help: "Pick any that sound like you, or skip.",
    options: (a) => FOCUS[topGoal(a) ?? "recovery"],
  },
  { id: "activity", kicker: "Lifestyle", kind: "single", title: "How often are you training?", options: () => ACTIVITY },
  { id: "sleepHours", kicker: "Lifestyle", kind: "single", title: "Real talk: how much sleep are you getting?", options: () => SLEEP_HOURS },
  { id: "stress", kicker: "Lifestyle", kind: "single", title: "How's your stress lately?", options: () => STRESS },
  {
    id: "forms",
    kicker: "Preferences",
    kind: "multi",
    min: 1,
    title: "What are you open to?",
    help: "Pick every way that works for you.",
    options: () => FORMS,
  },
  { id: "labsRecent", kicker: "Preferences", kind: "single", title: "Had blood work in the last year?", options: () => LABS_RECENT },
  { id: "tried", kicker: "Preferences", kind: "multi", min: 1, exclusive: "none", title: "Been down this road before?", help: "Pick all that apply.", options: () => TRIED },
  {
    id: "priorities",
    kicker: "Almost done",
    kind: "multi",
    min: 1,
    max: MAX_PRIORITIES,
    title: "What matters most in a plan?",
    help: `Pick up to ${MAX_PRIORITIES}.`,
    options: () => PRIORITIES,
  },
  { id: "timeline", kicker: "Last one", kind: "single", title: "When do you want to get started?", options: () => TIMELINE },
];

/** The goal that matters most: the one picked on "If you could only fix one?", or the only goal. */
export function topGoal(a: Partial<QuizAnswers>): GoalId | null {
  if (!a.goals?.length) return null;
  return a.primaryGoal && a.goals.includes(a.primaryGoal) ? a.primaryGoal : a.goals[0];
}

/** Goals with the top one first. */
export function orderedGoals(a: Pick<QuizAnswers, "goals" | "primaryGoal">): GoalId[] {
  const top = topGoal(a)!;
  return [top, ...a.goals.filter((g) => g !== top)];
}

/** The screens this visitor sees, given their answers so far. */
export const visibleQuestions = (a: Partial<QuizAnswers>) => QUESTIONS.filter((q) => !q.skip?.(a));
