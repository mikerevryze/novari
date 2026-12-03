import "server-only";
import { createHash } from "node:crypto";
import { sql } from "drizzle-orm";
import { executeRows } from "@/lib/catalog/query";
import { db } from "@/lib/db";

export const ANON_LIMIT = () => Number(process.env.CHAT_ANON_LIMIT) || 10;
const WINDOW_MINUTES = 60;

/** Salted hash so raw IP addresses are never stored. */
export function clientKey(headers: Headers) {
  const ip = headers.get("x-forwarded-for")?.split(",")[0]?.trim() || headers.get("x-real-ip") || "unknown";
  return createHash("sha256").update(`${process.env.AUTH_SECRET ?? ""}:chat:${ip}`).digest("hex").slice(0, 32);
}

/** Fixed-window counter. Returns whether this request is allowed and how many remain. */
export async function takeAnonymousToken(key: string) {
  const limit = ANON_LIMIT();
  const [row] = executeRows<{ count: number; window_start: Date }>(await db().execute(sql`
    insert into chat_rate_limits (key, window_start, count) values (${key}, now(), 1)
    on conflict (key) do update set
      count = case when chat_rate_limits.window_start < now() - make_interval(mins => ${WINDOW_MINUTES}) then 1 else chat_rate_limits.count + 1 end,
      window_start = case when chat_rate_limits.window_start < now() - make_interval(mins => ${WINDOW_MINUTES}) then now() else chat_rate_limits.window_start end
    returning count, window_start
  `));
  const count = Number(row.count);
  return { allowed: count <= limit, remaining: Math.max(0, limit - count), limit };
}
