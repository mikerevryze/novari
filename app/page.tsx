import Link from "next/link";
import { ButtonLink } from "@/components/Button";
import { ProgressRing } from "@/components/ProgressRing";
import { faq, goals, hero, howItWorks, trackerPreview } from "@/lib/copy/home";

export default function Home() {
  return (
    <>
      {/* Hero */}
      <section className="surface-dark bg-midnight text-paper">
        <div className="mx-auto max-w-6xl px-4 pb-16 pt-14 md:pb-24 md:pt-24">
          <p className="label text-paper/70">{hero.eyebrow}</p>
          <h1 className="mt-4 max-w-3xl text-4xl leading-tight md:text-6xl">{hero.heading}</h1>
          <p className="mt-5 max-w-xl text-lg text-paper/85">{hero.body}</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <ButtonLink href={hero.primaryCta.href} variant="primary">
              {hero.primaryCta.label}
            </ButtonLink>
            <ButtonLink href={hero.secondaryCta.href} variant="ghost-dark">
              {hero.secondaryCta.label}
            </ButtonLink>
          </div>
        </div>
      </section>

      {/* Goals */}
      <section aria-labelledby="goals-heading" className="mx-auto max-w-6xl px-4 py-14">
        <p className="label text-slate">04 goals</p>
        <h2 id="goals-heading" className="mt-2 text-2xl md:text-3xl">Start with what you want more of.</h2>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {goals.map((g, i) => (
            <li key={g.slug}>
              <Link
                href={`/shop?goal=${g.slug}`}
                className="group flex h-full flex-col rounded-card border border-line bg-paper p-5 transition-colors hover:border-midnight"
              >
                <span className="label text-slate">{String(i + 1).padStart(2, "0")}</span>
                <span className="mt-3 font-heading text-xl font-semibold">{g.title}</span>
                <span className="mt-2 text-slate">{g.body}</span>
                <span className="mt-4 font-medium underline-offset-4 group-hover:underline" aria-hidden="true">
                  See options →
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* How it works */}
      <section aria-labelledby="how-heading" className="bg-paper">
        <div className="mx-auto max-w-6xl px-4 py-14">
          <p className="label text-slate">How it works</p>
          <h2 id="how-heading" className="mt-2 text-2xl md:text-3xl">{howItWorks.heading}</h2>
          <ol className="mt-8 grid gap-6 md:grid-cols-3">
            {howItWorks.steps.map((s) => (
              <li key={s.n} className="rounded-card border border-line p-5">
                <span className="font-mono text-2xl font-medium">{s.n}</span>
                <h3 className="mt-3 text-lg">{s.title}</h3>
                <p className="mt-2 text-slate">{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Tracker preview */}
      <section aria-labelledby="tracker-heading" className="mx-auto max-w-6xl px-4 py-14">
        <div className="grid items-center gap-10 md:grid-cols-2">
          <div>
            <p className="label text-slate">Member tracker</p>
            <h2 id="tracker-heading" className="mt-2 text-2xl md:text-3xl">{trackerPreview.heading}</h2>
            <p className="mt-4 text-slate">{trackerPreview.body}</p>
          </div>
          <TrackerPreviewCard />
        </div>
      </section>

      {/* FAQ */}
      <section aria-labelledby="faq-heading" className="bg-paper">
        <div className="mx-auto max-w-3xl px-4 py-14">
          <p className="label text-slate">FAQ</p>
          <h2 id="faq-heading" className="mt-2 text-2xl md:text-3xl">{faq.length} questions people ask first.</h2>
          <div className="mt-6 divide-y divide-line border-y border-line">
            {faq.map((item) => (
              <details key={item.q} className="group">
                <summary className="flex min-h-tap cursor-pointer list-none items-center justify-between gap-4 py-4 font-medium">
                  {item.q}
                  <span aria-hidden="true" className="font-mono text-slate transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="pb-5 text-slate">{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

function TrackerPreviewCard() {
  const { sample, note } = trackerPreview;
  return (
    <div className="rounded-card border border-line bg-paper p-5" aria-label="Tracker preview with example data">
      <div className="flex items-center justify-between">
        <span className="label text-slate">Today</span>
        <span className="label text-slate">{note}</span>
      </div>
      <div className="mt-4 flex flex-col items-center gap-6 sm:flex-row sm:items-start">
        <ProgressRing day={sample.day} />
        <div className="w-full flex-1 space-y-3">
          {sample.doses.map((d) => (
            <div key={d.name} className="flex min-h-tap items-center justify-between rounded-button border border-line px-3">
              <span>
                <span className="font-mono text-sm text-slate">{d.time}</span> <span className="font-medium">{d.name}</span>
              </span>
              {d.logged ? (
                <span className="label rounded-full bg-tide px-2 py-1 text-paper">Logged</span>
              ) : (
                <span className="label text-slate">Due</span>
              )}
            </div>
          ))}
        </div>
      </div>
      <dl className="mt-6 grid grid-cols-5 gap-2">
        {sample.scores.map((s) => (
          <div key={s.label} className="text-center">
            <dt className="label text-[0.625rem] text-slate">{s.label}</dt>
            <dd className="mt-1 font-mono text-lg font-medium">
              {s.value}
              <span className="text-xs text-slate">/5</span>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
