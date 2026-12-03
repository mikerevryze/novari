/** Pure parsing helpers for scripts/import-catalog.ts. */

/** "$1,234.50" -> 123450 cents. Blank, "TBD" or anything non-numeric -> null. */
export function toCents(s: string | undefined): number | null {
  if (!s) return null;
  const m = s.replace(/,/g, "").match(/-?\$?\s*(-?\d+(?:\.\d+)?)/);
  if (!m || !/\d/.test(s) || /tbd/i.test(s)) return null;
  return Math.round(parseFloat(m[1]) * 100);
}

/** "Not in: OH, KY" anywhere in a note -> ["OH","KY"]. */
export function parseRestrictedStates(note: string | undefined): string[] {
  if (!note) return [];
  const m = note.match(/Not in:\s*([A-Z,\s]+)/i);
  if (!m) return [];
  return m[1].split(/[,\s]+/).map((s) => s.trim().toUpperCase()).filter((s) => /^[A-Z]{2}$/.test(s));
}

/** Removes cost hints like "= $112.5 per vial" so wholesale numbers never reach a variant label. */
export function cleanLabel(s: string): string {
  return s.replace(/=\s*\$[\d.,]+\s*per\s*\w+/gi, "").replace(/\$[\d.,]+/g, "").replace(/\s*\|\s*$/, "").replace(/\s+/g, " ").trim();
}

