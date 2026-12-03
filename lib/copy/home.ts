import { DISCLAIMERS } from "@/lib/compliance";

/**
 * Home page copy. Goal language only: no compound names anywhere on this page.
 * Voice: number first, second person, present tense, short sentences. The provider decides.
 */
export const hero = {
  eyebrow: "Telehealth for active adults",
  heading: "Make the next decade your best one.",
  body: "Take a 2-minute quiz. A licensed provider reviews your goals. If a provider decides a prescription fits, it ships to your door.",
  primaryCta: { label: "Take the 2-minute quiz", href: "/quiz" },
  secondaryCta: { label: "Browse the catalog", href: "/shop" },
};

export const goals = [
  { slug: "recovery", title: "Recovery", body: "Train hard this week and feel ready for the next one." },
  { slug: "sleep", title: "Sleep", body: "Fall asleep sooner and wake up with more in the tank." },
  { slug: "energy", title: "Energy", body: "Keep your focus steady from the first meeting to the last set." },
  { slug: "longevity", title: "Longevity", body: "Track what matters for the 10 years ahead, starting with your labs." },
];

export const howItWorks = {
  heading: "3 steps. You stay in charge of each one.",
  steps: [
    { n: "01", title: "Take the 2-minute quiz", body: "Tell us your goals and how you like to take things. No medical history needed here." },
    { n: "02", title: "A provider reviews", body: "A licensed provider completes a clinical evaluation. The provider decides if a prescription fits." },
    { n: "03", title: "It ships to you", body: "A licensed U.S. compounding pharmacy prepares your order and ships it to your door." },
  ],
};

export const trackerPreview = {
  heading: "See what you take next to how you feel.",
  body: "Log each dose in 1 tap. Rate 5 things in 15 seconds. After 30 days, your own data sits side by side.",
  sample: {
    day: 12,
    scores: [
      { label: "Energy", value: 4 },
      { label: "Sleep", value: 3 },
      { label: "Recovery", value: 4 },
      { label: "Mood", value: 5 },
      { label: "Soreness", value: 2 },
    ],
    doses: [
      { name: "Morning dose", time: "07:00", logged: true },
      { name: "Evening dose", time: "21:00", logged: false },
    ],
  },
  note: "Example data.",
};

export const faq = [
  {
    q: "Do I need a prescription?",
    a: "Yes. Every product requires a prescription from a licensed provider after a clinical evaluation. The provider decides if one fits for you.",
  },
  {
    q: "What does it cost?",
    a: "Each product page shows its price. Provider review fee: [PLACEHOLDER].",
  },
  {
    q: "How fast does it ship?",
    a: "Most orders ship within [PLACEHOLDER] business days after a provider approves the prescription.",
  },
  {
    q: "Is it available in my state?",
    a: "Availability varies by state. Pick your state in the catalog and you see what is available to you.",
  },
  {
    q: "What is a compounded medication?",
    a: DISCLAIMERS.compounded,
  },
  {
    q: "Who sees my health information?",
    a: "Your intake, prescription, and payment happen on our telehealth partner's secure pages. Novari never sees your card details and does not store your intake answers.",
  },
  {
    q: "How do I reach support?",
    a: "Email [PLACEHOLDER] or call [PLACEHOLDER].",
  },
];

/** Hero bento tiles. */
export const bento = {
  quiz: { kicker: "2-minute quiz", title: "What's your Novari type?", href: "/quiz" },
  catalog: { kicker: "The catalog", title: "Browse every option by goal.", href: "/shop" },
  badge: "Provider reviewed · Ships to your door · ",
  pillsLabel: "Shop by goal",
};

/** One full-bleed panel per goal. */
export const goalPanels = {
  primary: "Get started",
  secondary: "Is this right for me?",
  carouselLabel: (goal: string) => `Ways to take it for ${goal.toLowerCase()}`,
  options: (n: number) => `${n} ${n === 1 ? "option" : "options"}`,
};

export const askPreview = {
  kicker: "Ask Novari",
  heading: "Questions at 2 a.m.? Ask Novari.",
  body: "Plain answers from the Novari library, with the source for every answer. Educational only.",
  question: "How does Novari work?",
  answer:
    "You take a 2-minute quiz. A licensed provider reviews your goals. If a provider decides a prescription fits, a licensed U.S. compounding pharmacy prepares it and ships it to your door.",
  source: "How Novari works",
  cta: { label: "Ask a question", href: "/learn" },
};

export const quizPreview = {
  kicker: "The Novari quiz",
  heading: "What's your Novari type?",
  body: "A few quick taps about your goals and your week. Get your type, a short list worth talking through with a provider, and a card to send your friends.",
  cta: { label: "Find my type", href: "/quiz" },
};

export const trackerCta = { label: "Try the demo tracker", href: "/demo" };
