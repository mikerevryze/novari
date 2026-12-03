"use server";

import { and, eq, lt } from "drizzle-orm";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { createDemoMember } from "@/lib/demo/seed";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { isTimeZone } from "@/lib/tracker/time";
import { WIREFRAME } from "@/lib/wireframe";


/** Creates a throwaway member with sample history, signs them in, and opens the tracker. */
export async function startDemo(timezone: string): Promise<{ ok: false; error: string }> {
  if (process.env.DEMO_MODE !== "1" && !WIREFRAME) return { ok: false, error: "The demo is turned off on this site." };
  // Demo accounts last a day.
  await db().delete(users).where(and(eq(users.isDemo, true), lt(users.createdAt, new Date(Date.now() - 24 * 3600_000))));
  const tz = isTimeZone(timezone) ? timezone : "America/New_York";
  const { token, expires } = await createDemoMember(db(), tz);
  // Auth.js reads the __Secure- cookie name on https and the plain one on http.
  const h = await headers();
  const secure = (h.get("x-forwarded-proto") ?? "").startsWith("https") || (process.env.AUTH_URL ?? "").startsWith("https");
  (await cookies()).set(secure ? "__Secure-authjs.session-token" : "authjs.session-token", token, {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    expires,
  });
  redirect("/app");
}
