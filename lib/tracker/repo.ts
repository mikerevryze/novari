import "server-only";
import { and, asc, desc, eq, gte, lte } from "drizzle-orm";
import { db } from "@/lib/db";
import { categories, checkIns, doseLogs, metrics, products, protocolItems } from "@/lib/db/schema";

export type ProtocolRow = Awaited<ReturnType<typeof getProtocol>>[number];

/** The member's protocol items with display names (catalog name or their custom name). */
export async function getProtocol(userId: string) {
  const rows = await db()
    .select({
      id: protocolItems.id,
      productId: protocolItems.productId,
      customName: protocolItems.customName,
      doseLabel: protocolItems.doseLabel,
      daysOfWeek: protocolItems.daysOfWeek,
      times: protocolItems.times,
      startDate: protocolItems.startDate,
      endDate: protocolItems.endDate,
      status: protocolItems.status,
      productName: products.name,
      productSlug: products.slug,
      categorySlug: categories.slug,
    })
    .from(protocolItems)
    .leftJoin(products, eq(protocolItems.productId, products.id))
    .leftJoin(categories, eq(products.categoryId, categories.id))
    .where(eq(protocolItems.userId, userId))
    .orderBy(asc(protocolItems.createdAt));
  return rows.map((r) => ({ ...r, name: r.productName ?? r.customName ?? "Untitled" }));
}

export async function getDoseLogs(userId: string, from: Date, to: Date) {
  return db()
    .select()
    .from(doseLogs)
    .where(and(eq(doseLogs.userId, userId), gte(doseLogs.scheduledFor, from), lte(doseLogs.scheduledFor, to)))
    .orderBy(desc(doseLogs.scheduledFor));
}

export async function getCheckIns(userId: string, fromDate: string) {
  return db()
    .select()
    .from(checkIns)
    .where(and(eq(checkIns.userId, userId), gte(checkIns.date, fromDate)))
    .orderBy(asc(checkIns.date));
}

export async function getMetrics(userId: string, from: Date) {
  return db()
    .select()
    .from(metrics)
    .where(and(eq(metrics.userId, userId), gte(metrics.recordedAt, from)))
    .orderBy(asc(metrics.recordedAt));
}
