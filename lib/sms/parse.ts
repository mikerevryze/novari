/**
 * Parses a member's text reply. Deterministic on purpose: replies write to their health log.
 *
 *  "1", "yes", "taken", "done"   -> dose taken
 *  "2", "skip", "skipped", "no"  -> dose skipped
 *  "4 3 5 4 2" (or "4,3,5,4,2", "43542") -> check-in: energy, sleep, recovery, mood, soreness
 *      anything after the five numbers is kept as the note
 *  STOP / START / HELP keywords
 */
export type Reply =
  | { kind: "stop" }
  | { kind: "start" }
  | { kind: "help" }
  | { kind: "taken"; note: string | null }
  | { kind: "skipped"; note: string | null }
  | { kind: "check_in"; scores: [number, number, number, number, number]; note: string | null }
  | { kind: "unknown" };

const STOP = /^(stop|stopall|unsubscribe|cancel|end|quit|optout|opt out|revoke)$/;
const START = /^(start|unstop|resume|yes start)$/;
const HELP = /^(help|info|\?)$/;
const TAKEN = /^(1|y|yes|yep|yeah|taken|took it|done|did it|ok|👍|✅)(?![a-z0-9])[\s.!,:-]*(.*)$/i;
const SKIPPED = /^(2|n|no|nope|skip|skipped|missed)(?![a-z0-9])[\s.!,:-]*(.*)$/i;

export function parseReply(raw: string): Reply {
  const text = raw.trim().replace(/\s+/g, " ");
  const lower = text.toLowerCase().replace(/[.!]+$/, "");
  if (STOP.test(lower)) return { kind: "stop" };
  if (START.test(lower)) return { kind: "start" };
  if (HELP.test(lower)) return { kind: "help" };

  // Five scores 1-5: spaced, comma separated, or run together.
  const scores = text.match(/^([1-5])[\s,/-]*([1-5])[\s,/-]*([1-5])[\s,/-]*([1-5])[\s,/-]*([1-5])(?![0-9])[\s.,:-]*(.*)$/);
  if (scores) {
    const nums = scores.slice(1, 6).map(Number) as [number, number, number, number, number];
    return { kind: "check_in", scores: nums, note: scores[6]?.trim() || null };
  }

  const taken = text.match(TAKEN);
  if (taken) return { kind: "taken", note: taken[2]?.trim() || null };
  const skipped = text.match(SKIPPED);
  if (skipped) return { kind: "skipped", note: skipped[2]?.trim() || null };
  return { kind: "unknown" };
}

export function normalizePhone(raw: string): string | null {
  const digits = raw.replace(/[^\d+]/g, "");
  if (/^\+[1-9]\d{9,14}$/.test(digits)) return digits;
  const d = digits.replace(/\D/g, "");
  if (d.length === 10) return `+1${d}`;
  if (d.length === 11 && d.startsWith("1")) return `+${d}`;
  return null;
}
