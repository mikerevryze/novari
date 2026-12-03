import Link from "next/link";
import type { PublicLabPanel } from "@/lib/catalog/public";
import { LabPrice } from "./LabPrice";

export function LabCard({ lab }: { lab: PublicLabPanel }) {
  return (
    <li>
      <Link href={`/labs/${lab.slug}`} className="flex h-full flex-col rounded-card border border-line bg-paper p-5 hover:border-midnight">
        <span className="label text-slate">
          {lab.collection === "at_home_kit" ? "At-home kit" : "Lab visit"} · {lab.markers.length} markers
        </span>
        <span className="mt-2 font-heading text-lg font-semibold">{lab.name}</span>
        {lab.requirementNote && <span className="mt-1 text-sm text-slate">{lab.requirementNote}</span>}
        <span className="mt-4 flex-1" />
        <LabPrice price={lab.price} priceNyNj={lab.priceNyNj} />
      </Link>
    </li>
  );
}
