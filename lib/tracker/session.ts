import "server-only";
import { and, eq, gt } from "drizzle-orm";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { sessions, users } from "@/lib/db/schema";

/** For /app pages: the signed-in member, or a redirect to sign in. */
export async function requireMember(next = "/app") {
  await io(); // auth() reads random values; keep it out of the prerendered shell.
  const session = await auth();
  const id = session?.user?.id;
  if (!id) redirect(`/signin?next=${encodeURIComponent(next)}`);
  const [member] = await db().select().from(users).where(eq(users.id, id));
  if (!member) redirect("/signin");
  return member;
}

/** For server actions: the signed-in member id, or an error. */
export async function memberId() {
  const id = (await auth())?.user?.id;
  if (!id) throw new Error("Not signed in");
  return id;
}

/**
 * For API routes: the session cookie (website) or `Authorization: Bearer <session token>`
 * (a future native app holding an Auth.js database session).
 */
export async function userIdFromRequest(request: Request): Promise<string | null> {
  const bearer = request.headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1];
  if (bearer) {
    const [s] = await db()
      .select({ userId: sessions.userId })
      .from(sessions)
      .where(and(eq(sessions.sessionToken, bearer), gt(sessions.expires, new Date())));
    return s?.userId ?? null;
  }
  return (await auth())?.user?.id ?? null;
}
