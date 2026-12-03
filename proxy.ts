import { NextResponse, type NextRequest } from "next/server";
import { STUDIO_COOKIE_MAX_AGE, UTM_COOKIE } from "@/lib/states";
import { UTM_KEYS } from "@/lib/intake";

/**
 * Captures UTM params from any landing URL into a first-party cookie so the Start button can pass them on.
 * First-party only: nothing here talks to an ad or analytics platform.
 */
export function proxy(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const utm: Record<string, string> = {};
  for (const k of UTM_KEYS) {
    const v = params.get(k);
    if (v) utm[k] = v.slice(0, 100);
  }
  const res = NextResponse.next();
  if (Object.keys(utm).length) {
    res.cookies.set(UTM_COOKIE, JSON.stringify(utm), { maxAge: STUDIO_COOKIE_MAX_AGE, sameSite: "lax", httpOnly: true, path: "/" });
  }
  return res;
}

export const config = {
  matcher: ["/((?!_next/|api/|intake|s/|favicon|icon).*)"],
};
