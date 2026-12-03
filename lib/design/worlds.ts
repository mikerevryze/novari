import type { ArtSlot } from "@/components/Art";
import type { HeaderTheme } from "@/components/HeaderShell";

/** Each home goal has its own color world: panel color, text color, header theme and art. */
export const GOAL_WORLDS: Record<string, { panel: string; ink: string; muted: string; header: HeaderTheme; art: ArtSlot; dark: boolean }> = {
  recovery: { panel: "bg-clay", ink: "text-midnight", muted: "text-midnight/80", header: "clay", art: "goal-recovery", dark: false },
  sleep: { panel: "bg-midnight surface-dark", ink: "text-paper", muted: "text-paper/80", header: "dark", art: "goal-sleep", dark: true },
  energy: { panel: "bg-sand", ink: "text-midnight", muted: "text-midnight/80", header: "sand", art: "goal-energy", dark: false },
  longevity: { panel: "bg-teal surface-dark", ink: "text-paper", muted: "text-paper/80", header: "teal", art: "goal-longevity", dark: true },
};

/** Background tone behind product renders, per catalog category. */
export const CATEGORY_TONE: Record<string, string> = {
  weight: "bg-sand",
  recovery: "bg-clay",
  "growth-hormone": "bg-clay",
  "energy-longevity": "bg-teal",
  "focus-sleep": "bg-midnight",
  "sexual-health": "bg-dawn",
  hair: "bg-sand",
  "mens-hormones": "bg-teal",
  "womens-hormones": "bg-clay",
};

/** Which product render stands in for each form. */
export function renderFor(form: string): ArtSlot {
  switch (form) {
    case "injection":
      return "render-vial";
    case "sublingual":
      return "render-dropper";
    case "cream":
    case "patch":
      return "render-cream";
    case "nasal":
      return "render-nasal";
    default:
      return "render-tablets";
  }
}
