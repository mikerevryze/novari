import Link from "next/link";
import { ArrowIcon } from "@/components/Button";
import { Art } from "@/components/Art";
import type { PublicLabPanel } from "@/lib/catalog/public";
import { LabPrice } from "./LabPrice";

export function LabCard({ lab }: { lab: PublicLabPanel }) {
  const kit = lab.collection === "at_home_kit";
  return (
    <li>
      <Link href={`/labs/${lab.slug}`} className="lift nudge-parent group flex h-full flex-col overflow-hidden rounded-card bg-paper ring-1 ring-line">
        <span className={`relative block aspect-[16/9] overflow-hidden py-3 ${kit ? "bg-sand" : "bg-teal"}`}>
          <span aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(circle_at_50%_35%,rgb(255_255_255/0.4),transparent_60%)]" />
          <Art slot={kit ? "render-labkit" : "render-tubes"} sizes="(min-width: 1024px) 300px, 60vw" className="relative mx-auto h-full w-auto transition-transform duration-500 group-hover:scale-105" />
        </span>
        <span className="flex flex-1 flex-col p-5">
          <span className="label text-slate">
            {kit ? "At-home kit" : "Lab visit"} · {lab.markers.length} markers
          </span>
          <span className="mt-2 font-heading text-2xl font-semibold leading-tight">{lab.name}</span>
          {lab.requirementNote && <span className="mt-2 text-sm text-slate">{lab.requirementNote}</span>}
          <span className="mt-5 flex flex-1 items-end justify-between gap-2">
            <span className="text-lg"><LabPrice price={lab.price} priceNyNj={lab.priceNyNj} /></span>
            <span aria-hidden="true" className="nudge grid size-10 place-items-center rounded-full bg-midnight text-paper"><ArrowIcon /></span>
          </span>
        </span>
      </Link>
    </li>
  );
}
