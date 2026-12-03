import type { Metadata } from "next";
import { LabCard } from "@/components/catalog/LabCard";
import { StatePicker } from "@/components/catalog/StatePicker";
import { getLabPanels } from "@/lib/catalog/repo";
import { labsCopy } from "@/lib/copy/catalog";
import { DISCLAIMERS } from "@/lib/compliance";

export const metadata: Metadata = { title: labsCopy.title, description: labsCopy.description };

const ORDER = ["optional", "required", "advanced", "at_home"] as const;

export default async function LabsPage() {
  const labs = await getLabPanels();
  return (
    <section className="mx-auto max-w-6xl px-4 py-10">
      <p className="label text-slate">Labs · {labs.length} panels</p>
      <h1 className="mt-2 text-3xl md:text-4xl">{labsCopy.heading}</h1>
      <p className="mt-3 max-w-2xl text-slate">{labsCopy.intro}</p>
      <div className="mt-6">
        <StatePicker />
      </div>

      {ORDER.map((tier) => {
        const items = labs.filter((l) => l.tier === tier);
        const copy = labsCopy.tiers[tier];
        const featured = tier === "at_home" ? items.filter((l) => l.featured) : items;
        const rest = tier === "at_home" ? items.filter((l) => !l.featured) : [];
        return (
          <section key={tier} aria-labelledby={`tier-${tier}`} className="mt-12">
            <h2 id={`tier-${tier}`} className="text-xl md:text-2xl">
              {copy.title} <span className="font-mono text-base font-medium text-slate">{items.length}</span>
            </h2>
            <p className="mt-1 text-slate">{copy.body}</p>
            <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[...featured].sort((a, b) => Number(b.featured) - Number(a.featured)).map((l) => (
                <LabCard key={l.slug} lab={l} />
              ))}
            </ul>
            {rest.length > 0 && (
              <details className="group mt-4">
                <summary className="inline-flex min-h-tap cursor-pointer list-none items-center rounded-button border border-midnight px-4 font-semibold">
                  <span className="group-open:hidden">Show {rest.length} more kits</span>
                  <span className="hidden group-open:inline">Show fewer</span>
                </summary>
                <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {rest.map((l) => (
                    <LabCard key={l.slug} lab={l} />
                  ))}
                </ul>
              </details>
            )}
          </section>
        );
      })}

      <p className="mt-12 text-sm text-slate">{DISCLAIMERS.labs}</p>
    </section>
  );
}
