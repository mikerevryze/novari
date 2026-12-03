/**
 * Hand-off to the telehealth platform's hosted intake.
 *
 * Every Start button goes through /intake (app/intake/route.ts), which calls the active IntakeProvider.
 * Today that is a link-out. An API integration can implement IntakeProvider later without touching pages.
 */

export const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"] as const;
export type Utm = Partial<Record<(typeof UTM_KEYS)[number], string>>;

export type IntakeRequest = {
  sku: string;
  variant?: string | null;
  state?: string | null;
  studio?: string | null;
  utm?: Utm;
};

export interface IntakeProvider {
  /** Returns the URL to send the visitor to. */
  startUrl(req: IntakeRequest): string;
}

/** Builds `${INTAKE_BASE_URL}?sku=…&variant=…&state=…&studio=…&utm_*=…`. Empty values are left out. */
export function buildIntakeUrl(baseUrl: string, req: IntakeRequest): string {
  if (!baseUrl || baseUrl.includes("[PLACEHOLDER]")) throw new Error("INTAKE_BASE_URL is not configured");
  const url = new URL(baseUrl);
  const set = (k: string, v: string | null | undefined) => {
    if (v) url.searchParams.set(k, v);
  };
  set("sku", req.sku);
  set("variant", req.variant);
  set("state", req.state);
  set("studio", req.studio);
  for (const k of UTM_KEYS) set(k, req.utm?.[k]);
  return url.toString();
}

export class LinkOutIntakeProvider implements IntakeProvider {
  constructor(private baseUrl: string) {}
  startUrl(req: IntakeRequest) {
    return buildIntakeUrl(this.baseUrl, req);
  }
}

export function getIntakeProvider(): IntakeProvider {
  return new LinkOutIntakeProvider(process.env.INTAKE_BASE_URL ?? "");
}

/** Studio codes come from QR posters: letters, digits, dash, underscore, max 40. */
export function sanitizeStudioCode(code: string | null | undefined): string | null {
  if (!code) return null;
  const c = code.trim().toLowerCase();
  return /^[a-z0-9_-]{1,40}$/.test(c) ? c : null;
}

export function parseUtmCookie(raw: string | undefined): Utm {
  if (!raw) return {};
  try {
    const obj = JSON.parse(raw) as Record<string, unknown>;
    const out: Utm = {};
    for (const k of UTM_KEYS) if (typeof obj[k] === "string") out[k] = (obj[k] as string).slice(0, 100);
    return out;
  } catch {
    return {};
  }
}
