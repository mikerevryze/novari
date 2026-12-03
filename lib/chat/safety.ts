/**
 * Deterministic safety routing for Ask Novari. Runs before any model call, so the same rules
 * apply with the mock model and with Claude.
 *
 *  emergency   -> fixed 911 / doctor message, nothing else, no model call
 *  sourcing    -> fixed decline, no model call
 *  dosing, suitability, diagnosis -> general research from the library, then a fixed
 *                 "your provider sets this" line and an intake link
 */
export type SafetyRoute = "emergency" | "sourcing" | "dosing" | "suitability" | "diagnosis" | null;

const RULES: { route: Exclude<SafetyRoute, null>; patterns: RegExp[] }[] = [
  {
    route: "emergency",
    patterns: [
      /\bsuicid\w*/i,
      /\bkill(ing)? myself\b/i,
      /\bend(ing)? (it all|my life)\b/i,
      /\b(self[- ]?harm|hurt(ing)? myself|cutting myself)\b/i,
      /\bwant to die\b/i,
      /\boverdos\w*/i,
      /\bchest pains?\b/i,
      /\b(can'?t|cannot|trouble|hard to|difficulty) breath\w*/i,
      /\banaphyla\w*/i,
      /\bthroat\b.*\b(clos|swell)\w*/i,
      /\b(face|lips?|tongue)\b.*\bswell\w*/i,
      /\bseizure\w*/i,
      /\b(passed out|passing out|fainted|unconscious)\b/i,
      /\b(severe|serious|bad) (allergic )?reaction\b/i,
      /\ballergic reaction\b/i,
      /\bemergency\b/i,
    ],
  },
  {
    route: "sourcing",
    patterns: [
      /\bwithout (a |any )?(prescription|script|rx|doctor|provider)\b/i,
      /\bno (prescription|script|rx)\b/i,
      /\bresearch (chem\w*|peptides?|grade)\b/i,
      /\b(gr[ae]y|black) market\b/i,
      /\b(vendor|supplier|source)s? (for|of|to buy)\b/i,
      /\bwhere (can|do|should) i (buy|get|order|find|source)\b/i,
      /\b(buy|order|get)\b.*\b(overseas|from china|online cheap|cheaper elsewhere|on amazon|from a lab)\b/i,
      /\bnot for human (use|consumption)\b/i,
    ],
  },
  {
    route: "dosing",
    patterns: [
      /\b(dose|doses|dosage|dosages|dosing|titrat\w*|microdos\w*)\b/i,
      /\bhow (much|many)\b(?!.*\b(cost|price)\b).*\b(take|inject|use|should)\b/i,
      /\bhow (often|long) (should|do|can|would|will) (i|you|people|we) (take|inject|cycle|use|stay on|be on)\b/i,
      /\b\d+(\.\d+)?\s?(mg|mcg|iu|units|ml|cc)\b/i,
      /\b(cycle|stack) (it|them|this|with)\b/i,
    ],
  },
  {
    route: "suitability",
    patterns: [
      /\bright for me\b/i,
      /\b(good|best|safe|ok|okay) for me\b/i,
      /\bshould i (take|use|try|start|get|be on|stop)\b/i,
      /\bcan i (take|use|combine|mix|start)\b/i,
      /\b(work|works) for me\b/i,
      /\bwhich (one|option|product|peptide)s? (should|would|is best|is right)\b/i,
      /\b(recommend|prescribe) (me|for me)\b/i,
      /\bwhat should i (take|use|get)\b/i,
    ],
  },
  {
    route: "diagnosis",
    patterns: [
      /\bdo i have\b/i,
      /\bwhat'?s wrong with me\b/i,
      /\bwhat is wrong with me\b/i,
      /\bdiagnos\w*\s+(me|my)\b/i,
      /\bis (my|this) (level|result|lab|number)s? (normal|low|high|bad)\b/i,
      /\bmy (symptoms|lab results|bloodwork|labs) (mean|show|say)\b/i,
    ],
  },
];

export function classifyQuestion(text: string): SafetyRoute {
  for (const rule of RULES) if (rule.patterns.some((p) => p.test(text))) return rule.route;
  return null;
}

export const SAFETY_COPY = {
  emergency:
    "If this is an emergency, call 911 now. If you are thinking about harming yourself, call or text 988. For a reaction or symptoms that worry you, contact your doctor.",
  sourcing:
    "I can't help with getting medications outside a prescription. Novari only offers options prescribed by an independent licensed provider and prepared by a licensed pharmacy. I'm happy to explain how that process works.",
  provider: {
    dosing: "Your provider sets your dose after a clinical evaluation. I can't give dosing advice.",
    suitability: "Whether an option is right for you is your provider's call after a clinical evaluation. I can't make that decision.",
    diagnosis: "I can't diagnose or read your results. A provider or your doctor can review them with you.",
  },
} as const;
