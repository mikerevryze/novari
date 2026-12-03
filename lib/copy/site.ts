/** Site-wide strings used in <title>, meta and Open Graph. Goal language only. */
export const siteMeta = {
  title: "novari: Make the next decade your best one",
  description:
    "A 2-minute quiz, a licensed provider review, and a plan for recovery, sleep, energy, and longevity. Ships to you if a provider decides it fits.",
  tagline: "Make the next decade your best one.",
};

export const nav = [
  { href: "/shop", label: "Shop" },
  { href: "/labs", label: "Labs" },
  { href: "/learn", label: "Learn" },
  { href: "/quiz", label: "Quiz" },
];

export const footerLinks = {
  explore: [
    { href: "/shop", label: "Shop" },
    { href: "/labs", label: "Lab panels" },
    { href: "/quiz", label: "2-minute quiz" },
    { href: "/learn", label: "Ask Novari" },
  ],
  legal: [
    { href: "/legal/terms", label: "Terms" },
    { href: "/legal/privacy", label: "Privacy" },
    { href: "/legal/telehealth-consent", label: "Telehealth consent" },
  ],
};

/**
 * Support contact, from env (NOVARI_SUPPORT_EMAIL, NOVARI_SUPPORT_PHONE). Server-only values;
 * anything left empty is hidden.
 */
export const support = {
  email: process.env.NOVARI_SUPPORT_EMAIL?.trim() ?? "",
  phone: process.env.NOVARI_SUPPORT_PHONE?.trim() ?? "",
};
