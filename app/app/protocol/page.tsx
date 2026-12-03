import type { Metadata } from "next";
import { Suspense } from "react";
import { ProtocolList } from "@/components/tracker/ProtocolList";
import { getProducts } from "@/lib/catalog/repo";
import { getProtocol } from "@/lib/tracker/repo";
import { requireMember } from "@/lib/tracker/session";
import { scheduleLabel } from "@/lib/tracker/format";
import { localDate } from "@/lib/tracker/time";

export const metadata: Metadata = { title: "Protocol" };

export default function ProtocolPage() {
  return (
    <>
      <h1 className="text-3xl">What you take.</h1>
      <p className="mt-2 text-slate">Add each item with the dose exactly as your prescription label says. Your provider sets doses.</p>
      <div className="mt-6">
        <Suspense fallback={<div className="h-64" aria-busy="true" />}>
          <Protocol />
        </Suspense>
      </div>
    </>
  );
}

async function Protocol() {
  const me = await requireMember("/app/protocol");
  const [items, products] = await Promise.all([getProtocol(me.id), getProducts()]);
  return (
    <ProtocolList
      today={localDate(me.timezone)}
      products={products.filter((p) => p.status !== "coming_soon").map((p) => ({ slug: p.slug, name: p.name, category: p.categoryName }))}
      items={items.map((i) => ({
        id: i.id,
        name: i.name,
        status: i.status,
        productSlug: i.productSlug,
        customName: i.customName,
        doseLabel: i.doseLabel,
        daysOfWeek: i.daysOfWeek,
        times: i.times,
        startDate: i.startDate,
        endDate: i.endDate,
        scheduleLabel: scheduleLabel(i),
      }))}
    />
  );
}
