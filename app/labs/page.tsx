import type { Metadata } from "next";
import { Art } from "@/components/Art";
import { LabCard } from "@/components/catalog/LabCard";
import { StatePicker } from "@/components/catalog/StatePicker";
import { StickyQuizCta } from "@/components/StickyQuizCta";
import { getLabPanels } from "@/lib/catalog/repo";
import { labsCopy } from "@/lib/copy/catalog";
import { DISCLAIMERS } from "@/lib/compliance";

export const metadata: Metadata = { title: labsCopy.title, description: labsCopy.description };

const ORDER = ["optional", "required", "advanced", "at_home"] as const;

export default async function LabsPage() {
  const labs = await getLabPanels();
  return (
    <section className="shell pb-16 pt-4 md:pt-6">
      <div data-header="teal" className="surface-dark relative overflow-hidden rounded-panel bg-teal px-6 py-10 text-paper md:px-12 md:py-16">
        <div className="relative z-10 md:max-w-[60%]">
          <p className="label text-paper/75">Labs · {labs.length} panels</p>
          <h1 className="mt-3 text-4xl leading-[1.05] md:text-7xl">{labsCopy.heading}</h1>
          <p className="mt-4 max-w-2xl text-lg text-paper/85">{labsCopy.intro}</p>
          <div className="mt-8 max-w-xl">
            <StatePicker />
          </div>
        </div>
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-6 right-0 hidden w-[38%] max-w-md md:block">
          <Art slot="render-labkit" sizes="400px" />
        </div>
      </div>

      {ORDER.map((tier) => {
        const items = labs.filter((l) => l.tier === tier);
        const copy = labsCopy.tiers[tier];
        const featured = tier === "at_home" ? items.filter((l) => l.featured) : items;
        const rest = tier === "at_home" ? items.filter((l) => !l.featured) : [];
        return (
          <section key={tier} aria-labelledby={`tier-${tier}`} className="mt-12">
            <h2 id={`tier-${tier}`} className="text-2xl md:text-3xl">
              {copy.title} <span className="font-mono text-base font-medium text-slate">{items.length}</span>
            </h2>
            <p className="mt-1 text-slate">{copy.body}</p>
            <ul className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {[...featured].sort((a, b) => Number(b.featured) - Number(a.featured)).map((l) => (
                <LabCard key={l.slug} lab={l} />
              ))}
            </ul>
            {rest.length > 0 && (
              <details className="group mt-4">
                <summary className="inline-flex min-h-tap cursor-pointer list-none items-center rounded-full border border-midnight px-5 font-semibold">
                  <span className="group-open:hidden">Show {rest.length} more kits</span>
                  <span className="hidden group-open:inline">Show fewer</span>
                </summary>
                <ul className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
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
      <StickyQuizCta />
    </section>
  );
}
