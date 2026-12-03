/**
 * Catalog page copy. Titles and meta descriptions use goal language only, never compound names.
 * tests/unit/compliance.test.ts checks every value produced here.
 */
export const categoryCopy: Record<string, { title: string; description: string; intro: string }> = {
  weight: {
    title: "Weight",
    description: "Options for weight goals, reviewed by a licensed provider. Labs and follow-up included in the process.",
    intro: "Weekly and daily options. A provider reviews your labs and history, then decides what fits.",
  },
  recovery: {
    title: "Recovery and repair",
    description: "Options for recovery after training, reviewed by a licensed provider.",
    intro: "For people who train hard and want to bounce back sooner. A provider decides what fits.",
  },
  "growth-hormone": {
    title: "Growth hormone support",
    description: "Options that support your body's own growth hormone signaling, reviewed by a licensed provider.",
    intro: "Options that work with your body's own signaling. A provider decides what fits.",
  },
  "energy-longevity": {
    title: "Energy and longevity",
    description: "Options for steady energy and the decade ahead, reviewed by a licensed provider.",
    intro: "For energy today and the 10 years ahead. A provider decides what fits.",
  },
  "focus-sleep": {
    title: "Focus and sleep",
    description: "Options for focus and better sleep, reviewed by a licensed provider.",
    intro: "Sharper days and deeper nights. A provider decides what fits.",
  },
  "sexual-health": {
    title: "Sexual health",
    description: "Discreet sexual health options for men and women, reviewed by a licensed provider.",
    intro: "Discreet options for men and women. A provider decides what fits.",
  },
  hair: {
    title: "Hair",
    description: "Daily hair options, reviewed by a licensed provider.",
    intro: "1 tablet a day. A provider decides what fits.",
  },
  "mens-hormones": {
    title: "Men's hormones",
    description: "Hormone options for men, with required labs and ongoing provider review.",
    intro: "Labs first, then a provider review. Ongoing labs keep you on track.",
  },
  "womens-hormones": {
    title: "Women's hormones",
    description: "Hormone options for women, reviewed by a licensed provider.",
    intro: "Options for every stage. A provider reviews your history and decides what fits.",
  },
};

export const shopCopy = {
  title: "Shop by goal",
  description: "Browse options for recovery, sleep, energy, longevity, weight, and hormones. Availability varies by state.",
  heading: "Find what fits your goal.",
  intro: "Every option needs a prescription. Pick your state, browse, then start with a provider.",
};

export const labsCopy = {
  title: "Lab panels",
  description: "Lab panels for wellness monitoring, at a lab near you or with an at-home kit.",
  heading: "Know your numbers.",
  intro: "Panels at a lab near you or a kit you use at home. Some options need a panel first.",
  tiers: {
    optional: { title: "Wellness panels", body: "Order any of these on their own." },
    required: { title: "Required panels", body: "Some options need one of these before you start and on a schedule after." },
    advanced: { title: "Advanced panels", body: "Deeper looks at heart, metabolism, stress, immunity, and fertility." },
    at_home: { title: "At-home kits", body: "A small device collects a sample at home. You ship it back in the prepaid box." },
  },
};

/** <title> and meta for a product page: category-level goal language, no compound names. */
export function productMeta(categorySlug: string) {
  const c = categoryCopy[categorySlug];
  return {
    title: c ? `${c.title} option` : "Product details",
    description: c ? `${c.description} Requires a prescription. Availability varies by state.` : shopCopy.description,
  };
}

/** <title> for a lab page. Lab names can include compound names, so titles stay generic. */
export function labMeta(tier: keyof typeof labsCopy.tiers) {
  return { title: labsCopy.tiers[tier].title.replace(/s$/, ""), description: labsCopy.description };
}

const howTaken: Record<string, string> = {
  injection: "A small injection under the skin. Your provider shows you how and sets your dose.",
  sublingual: "Drops or a tablet held under the tongue. Your provider sets your dose.",
  oral: "By mouth. Your provider sets your dose.",
  tablet: "A tablet by mouth. Your provider sets your dose.",
  capsule: "A capsule by mouth. Your provider sets your dose.",
  troche: "A troche that dissolves in your mouth. Your provider sets your dose.",
  cream: "A cream you apply to the skin. Your provider sets how much and where.",
  nasal: "A nasal spray. Your provider sets your dose.",
  patch: "A patch you wear on the skin. Your provider sets your dose.",
};

/** The "What people ask about" section on a product page. Facts only; dosing is always the provider's call. */
export function productQuestions(p: {
  form: string;
  supplyNote: string | null;
  requiredLabs: { name: string }[];
  restrictedStates: string[];
}) {
  return [
    { q: "How do I take it?", a: howTaken[p.form] ?? "Your provider explains how to take it and sets your dose." },
    { q: "How long does a supply last?", a: p.supplyNote ? `${p.supplyNote[0].toUpperCase()}${p.supplyNote.slice(1)}.` : "[PLACEHOLDER]" },
    {
      q: "Do I need labs first?",
      a: p.requiredLabs.length
        ? `Yes. ${p.requiredLabs.length} lab panel${p.requiredLabs.length > 1 ? "s are" : " is"} required. See the checklist on this page.`
        : "Not for this option. Your provider may still ask for labs.",
    },
    {
      q: "Is it available where I live?",
      a: p.restrictedStates.length
        ? `Not in ${p.restrictedStates.length} state${p.restrictedStates.length > 1 ? "s" : ""}: ${p.restrictedStates.join(", ")}. Pick your state to check.`
        : "Availability varies by state. Pick your state to check.",
    },
    { q: "How fast does it ship?", a: "Most orders ship within [PLACEHOLDER] business days after a provider approves the prescription." },
  ];
}
