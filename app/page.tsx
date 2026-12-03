import Link from "next/link";
import { Art, type ArtSlot } from "@/components/Art";
import { Arrow, ArrowIcon, ButtonLink } from "@/components/Button";
import { Availability } from "@/components/catalog/Availability";
import { ProductArt } from "@/components/catalog/ProductCard";
import { Carousel } from "@/components/home/Carousel";
import { ChatPreview } from "@/components/home/ChatPreview";
import { RotatingBadge } from "@/components/home/RotatingBadge";
import { TiltTypeCard } from "@/components/home/TiltTypeCard";
import { TrackerPhone } from "@/components/home/TrackerPhone";
import { Reveal, RevealItem } from "@/components/motion/Reveal";
import { StickyQuizCta } from "@/components/StickyQuizCta";
import { getProducts } from "@/lib/catalog/repo";
import { askPreview, bento, faq, goalPanels, goals, hero, howItWorks, quizPreview, trackerCta, trackerPreview } from "@/lib/copy/home";
import { support } from "@/lib/copy/site";
import { GOAL_WORLDS, renderFor } from "@/lib/design/worlds";
import { goalOptions, type GoalOption } from "@/lib/home/goal-options";

const GOAL_THUMB: Record<string, string> = { recovery: "injection", sleep: "tablet", energy: "nasal", longevity: "sublingual" };
const HOW_ART: ArtSlot[] = ["how-quiz", "how-provider", "how-ship"];

export default async function Home() {
  const products = await getProducts();
  return (
    <>
      <Hero />
      {goals.map((g, i) => (
        <GoalPanel key={g.slug} goal={g} index={i} options={goalOptions(products, g.slug)} />
      ))}
      <TrackerSection />
      <AskSection />
      <QuizSection />
      <HowItWorks />
      <Faq />
      <StickyQuizCta after={720} />
    </>
  );
}

function Hero() {
  return (
    <section data-header="cream" aria-labelledby="hero-heading" className="shell grid gap-8 pb-10 pt-8 md:pt-14 lg:grid-cols-12 lg:gap-10 lg:pb-16">
      <div className="lg:col-span-5 lg:pt-6">
        <p className="label text-tide">{hero.eyebrow}</p>
        <h1 id="hero-heading" className="mt-4 text-[2.75rem] leading-[1.02] tracking-[-0.03em] sm:text-6xl lg:text-[5.5rem] xl:text-[6rem]">
          {hero.heading}
        </h1>
        <p className="mt-6 max-w-md text-lg text-slate md:text-xl">{hero.body}</p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <ButtonLink href={hero.primaryCta.href} variant="primary" arrow className="text-lg">
            {hero.primaryCta.label}
          </ButtonLink>
          <ButtonLink href={hero.secondaryCta.href} variant="ghost" className="text-lg">
            {hero.secondaryCta.label}
          </ButtonLink>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:col-span-7 md:gap-4">
        <BentoTile href={bento.quiz.href} kicker={bento.quiz.kicker} title={bento.quiz.title} art="hero-quiz" tone="surface-dark bg-midnight text-paper" scrim="from-midnight/90" />
        <div className="relative">
          <BentoTile href={bento.catalog.href} kicker={bento.catalog.kicker} title={bento.catalog.title} art="hero-catalog" tone="bg-sand text-midnight" scrim="from-sand/95" />
          <RotatingBadge text={bento.badge} size={96} className="pointer-events-none absolute right-4 top-4 md:right-5 md:top-5" />
        </div>
        <nav aria-label={bento.pillsLabel} className="sm:col-span-2">
          <ul className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
            {goals.map((g) => {
              const w = GOAL_WORLDS[g.slug];
              return (
                <li key={g.slug}>
                  <Link
                    href={`/shop?goal=${g.slug}`}
                    className={`lift nudge-parent flex min-h-16 items-center gap-2 rounded-full py-1.5 pl-1.5 pr-3 sm:min-h-20 sm:pr-4 ${w.panel} ${w.ink}`}
                  >
                    <span className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-full bg-paper/25 sm:size-14">
                      <Art slot={renderFor(GOAL_THUMB[g.slug])} sizes="56px" className="h-10 w-auto sm:h-12" />
                    </span>
                    <span className="flex-1 font-heading text-base font-semibold sm:text-lg">{g.title}</span>
                    <Arrow />
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </section>
  );
}

function BentoTile({ href, kicker, title, art, tone, scrim }: { href: string; kicker: string; title: string; art: ArtSlot; tone: string; scrim: string }) {
  return (
    <Link href={href} className={`lift nudge-parent group relative flex aspect-[5/4] max-h-[34rem] w-full flex-col justify-between overflow-hidden rounded-panel p-6 sm:aspect-[4/5] ${tone}`}>
      <div className="absolute inset-0">
        <Art slot={art} fill eager sizes="(min-width: 1024px) 28vw, (min-width: 640px) 50vw, 100vw" className="transition-transform duration-700 group-hover:scale-105" />
        <div aria-hidden="true" className={`absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t ${scrim} to-transparent`} />
      </div>
      <p className="label relative w-fit rounded-full bg-paper/90 px-3 py-1.5 text-midnight">{kicker}</p>
      <p className="relative flex items-end justify-between gap-3">
        <span className="max-w-[14ch] font-heading text-3xl font-semibold leading-tight drop-shadow-sm">{title}</span>
        <span aria-hidden="true" className="nudge grid size-12 shrink-0 place-items-center rounded-full bg-dawn text-xl text-midnight"><ArrowIcon /></span>
      </p>
    </Link>
  );
}

function GoalPanel({ goal, index, options }: { goal: (typeof goals)[number]; index: number; options: GoalOption[] }) {
  const w = GOAL_WORLDS[goal.slug];
  return (
    <section data-header={w.header} aria-labelledby={`goal-${goal.slug}`} className="px-2 py-1 md:px-4 md:py-2">
      <div className={`overflow-hidden rounded-panel ${w.panel} ${w.ink}`}>
        <div className="mx-auto max-w-[85rem] px-6 py-12 md:px-12 md:py-20">
          <div className="grid items-center gap-10 lg:grid-cols-2">
            <Reveal>
              <RevealItem>
                <p className={`label ${w.muted}`}>
                  {String(index + 1).padStart(2, "0")} · {goal.title}
                </p>
              </RevealItem>
              <RevealItem>
                <h2 id={`goal-${goal.slug}`} className="mt-4 text-5xl leading-[1.02] tracking-[-0.03em] md:text-7xl">
                  {goal.title}
                  <span className="text-dawn">.</span>
                </h2>
              </RevealItem>
              <RevealItem>
                <p className={`mt-5 max-w-lg text-xl md:text-2xl ${w.muted}`}>{goal.body}</p>
              </RevealItem>
              <RevealItem className="mt-8 flex flex-col gap-3 sm:flex-row">
                <ButtonLink href={`/shop?goal=${goal.slug}`} variant="primary" arrow className="text-lg">
                  {goalPanels.primary}
                </ButtonLink>
                <ButtonLink href="/quiz" variant={w.dark ? "glass" : "ghost"} className="text-lg">
                  {goalPanels.secondary}
                </ButtonLink>
              </RevealItem>
            </Reveal>
            <div className="relative aspect-[4/3] overflow-hidden rounded-[24px] shadow-[0_30px_60px_-30px_rgb(20_23_58/0.6)]">
              <Art slot={w.art} fill sizes="(min-width: 1024px) 40vw, 100vw" />
            </div>
          </div>
          {options.length > 0 && (
            <div className="mt-12">
              <Carousel label={goalPanels.carouselLabel(goal.title)} tone={w.dark ? "dark" : "light"}>
                {options.map((o) => (
                  <li key={o.key} className="w-64 shrink-0 snap-start md:w-72">
                    <Link
                      href={o.href}
                      draggable={false}
                      className="lift nudge-parent group flex h-full flex-col overflow-hidden rounded-card bg-paper text-midnight"
                    >
                      <span className="relative block">
                        <ProductArt product={{ categorySlug: o.categorySlug, form: o.form }} avoid={w.panel} className="aspect-[4/3] py-3" />
                        <span className="absolute left-3 top-3">
                          <Availability restrictedStates={o.restrictedStates} status="active" chip />
                        </span>
                      </span>
                      <span className="flex flex-1 flex-col p-4">
                        <span className="label text-slate">{goalPanels.options(o.count)}</span>
                        <span className="mt-1 font-heading text-xl font-semibold">{o.title}</span>
                        <span className="text-slate">{o.category}</span>
                        <span className="mt-4 flex items-center justify-between">
                          <span className="font-mono font-medium">{o.from}</span>
                          <span aria-hidden="true" className="nudge grid size-9 place-items-center rounded-full bg-midnight text-paper"><ArrowIcon /></span>
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </Carousel>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function TrackerSection() {
  return (
    <section data-header="cream" aria-labelledby="tracker-heading" className="shell py-16 md:py-24">
      <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
        <Reveal>
          <RevealItem>
            <p className="label text-tide">Member tracker</p>
          </RevealItem>
          <RevealItem>
            <h2 id="tracker-heading" className="mt-4 text-4xl leading-[1.05] md:text-6xl">{trackerPreview.heading}</h2>
          </RevealItem>
          <RevealItem>
            <p className="mt-5 max-w-lg text-xl text-slate">{trackerPreview.body}</p>
          </RevealItem>
          <RevealItem className="mt-8">
            <ButtonLink href={trackerCta.href} variant="secondary" arrow className="text-lg">
              {trackerCta.label}
            </ButtonLink>
          </RevealItem>
        </Reveal>
        <TrackerPhone />
      </div>
    </section>
  );
}

function AskSection() {
  return (
    <section data-header="sand" aria-labelledby="ask-heading" className="px-2 md:px-4">
      <div className="rounded-panel bg-sand">
        <div className="mx-auto grid max-w-[85rem] items-center gap-10 px-6 py-14 md:px-12 md:py-20 lg:grid-cols-2 lg:gap-16">
          <Reveal>
            <RevealItem>
              <p className="label text-midnight/70">{askPreview.kicker}</p>
            </RevealItem>
            <RevealItem>
              <h2 id="ask-heading" className="mt-4 text-4xl leading-[1.05] md:text-6xl">{askPreview.heading}</h2>
            </RevealItem>
            <RevealItem>
              <p className="mt-5 max-w-lg text-xl text-midnight/80">{askPreview.body}</p>
            </RevealItem>
          </Reveal>
          <ChatPreview />
        </div>
      </div>
    </section>
  );
}

function QuizSection() {
  return (
    <section data-header="dark" aria-labelledby="quiz-heading" className="px-2 py-2 md:px-4 md:py-4">
      <div className="surface-dark rounded-panel bg-midnight text-paper">
        <div className="mx-auto grid max-w-[85rem] items-center gap-12 px-6 py-14 md:px-12 md:py-24 lg:grid-cols-2">
          <Reveal>
            <RevealItem>
              <p className="label text-dawn">{quizPreview.kicker}</p>
            </RevealItem>
            <RevealItem>
              <h2 id="quiz-heading" className="mt-4 text-5xl leading-[1.02] md:text-7xl">
                {quizPreview.heading.replace(/\?$/, "")}
                <span className="text-dawn">?</span>
              </h2>
            </RevealItem>
            <RevealItem>
              <p className="mt-5 max-w-lg text-xl text-paper/80">{quizPreview.body}</p>
            </RevealItem>
            <RevealItem className="mt-8">
              <ButtonLink href={quizPreview.cta.href} variant="primary" arrow className="text-lg">
                {quizPreview.cta.label}
              </ButtonLink>
            </RevealItem>
          </Reveal>
          <TiltTypeCard />
        </div>
      </div>
    </section>
  );
}

function HowItWorks() {
  return (
    <section data-header="cream" aria-labelledby="how-heading" className="shell py-16 md:py-24">
      <p className="label text-tide">How it works</p>
      <h2 id="how-heading" className="mt-4 max-w-3xl text-4xl leading-[1.05] md:text-6xl">{howItWorks.heading}</h2>
      <Reveal as="ol" className="mt-12 grid gap-10 md:grid-cols-3 md:gap-8">
        {howItWorks.steps.map((s, i) => (
          <RevealItem as="li" key={s.n}>
            <div className="relative aspect-square overflow-hidden rounded-panel">
              <Art slot={HOW_ART[i]} fill sizes="(min-width: 768px) 30vw, 100vw" />
              <span className="absolute left-4 top-4 grid size-12 place-items-center rounded-full bg-paper font-mono text-lg font-medium shadow-md">{s.n}</span>
            </div>
            <h3 className="mt-6 text-2xl">{s.title}</h3>
            <p className="mt-2 text-lg text-slate">{s.body}</p>
          </RevealItem>
        ))}
      </Reveal>
    </section>
  );
}

function Faq() {
  // The support answer uses the configured contact when there is one.
  const items = faq.map((item) =>
    item.q === "How do I reach support?" && (support.email || support.phone)
      ? { ...item, a: [support.email && `Email ${support.email}`, support.phone && `call ${support.phone}`].filter(Boolean).join(" or ") + "." }
      : item,
  );
  return (
    <section data-header="cream" aria-labelledby="faq-heading" className="shell pb-20 md:pb-28">
      <div className="grid gap-10 rounded-panel bg-paper p-6 md:p-12 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <p className="label text-tide">FAQ</p>
          <h2 id="faq-heading" className="mt-4 text-4xl leading-[1.05] md:text-5xl">{faq.length} questions people ask first.</h2>
        </div>
        <div className="space-y-3 lg:col-span-8">
          {items.map((item) => (
            <details key={item.q} className="group rounded-card bg-cream px-5 transition-colors open:bg-sand">
              <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 py-4 text-lg font-medium">
                {item.q}
                <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-paper font-mono transition-transform group-open:rotate-45">+</span>
              </summary>
              <p className="pb-5 text-lg text-slate">{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
