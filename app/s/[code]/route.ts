import { NextResponse, type NextRequest } from "next/server";
import { sanitizeStudioCode, UTM_KEYS } from "@/lib/intake";
import { STUDIO_COOKIE, STUDIO_COOKIE_MAX_AGE, UTM_COOKIE } from "@/lib/states";

/** Studio QR entry: /s/[code] stores the studio code for 30 days, then sends the visitor home. */
export async function GET(request: NextRequest, ctx: RouteContext<"/s/[code]">) {
  const { code } = await ctx.params;
  const res = NextResponse.redirect(new URL("/", request.url), 307);
  const studio = sanitizeStudioCode(code);
  const opts = { maxAge: STUDIO_COOKIE_MAX_AGE, sameSite: "lax" as const, httpOnly: true, path: "/" };
  if (studio) res.cookies.set(STUDIO_COOKIE, studio, opts);

  const utm: Record<string, string> = { utm_source: "studio", utm_medium: "qr", ...(studio ? { utm_campaign: studio } : {}) };
  for (const k of UTM_KEYS) {
    const v = request.nextUrl.searchParams.get(k);
    if (v) utm[k] = v.slice(0, 100);
  }
  res.cookies.set(UTM_COOKIE, JSON.stringify(utm), opts);
  return res;
}
