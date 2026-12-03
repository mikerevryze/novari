import { sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { metrics } from "@/lib/db/schema";
import { METRICS, metricBatch } from "@/lib/tracker/metrics";
import { userIdFromRequest } from "@/lib/tracker/session";

/**
 * POST /api/metrics/batch: up to 500 metric records for the signed-in member.
 * Idempotent on (user, type, recordedAt, source): sending the same record again updates it.
 * Spec for the future mobile app: docs/mobile-sync.md.
 */
export async function POST(request: Request) {
  const userId = await userIdFromRequest(request);
  if (!userId) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = metricBatch.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "Invalid records", issues: parsed.error.issues.slice(0, 10) }, { status: 400 });
  }

  // Collapse duplicates inside one batch (last one wins) so the upsert never hits the same row twice.
  const rows = new Map<string, typeof metrics.$inferInsert>();
  for (const r of parsed.data.records) {
    const recordedAt = new Date(r.recordedAt);
    rows.set(`${r.type}|${recordedAt.toISOString()}|${r.source}`, {
      userId,
      type: r.type,
      value: r.value,
      unit: r.unit ?? METRICS[r.type].unit,
      recordedAt,
      source: r.source,
    });
  }
  const result = await db()
    .insert(metrics)
    .values([...rows.values()])
    .onConflictDoUpdate({
      target: [metrics.userId, metrics.type, metrics.recordedAt, metrics.source],
      set: { value: sql`excluded.value`, unit: sql`excluded.unit` },
    })
    .returning({ id: metrics.id });

  return Response.json({ received: parsed.data.records.length, upserted: result.length });
}
