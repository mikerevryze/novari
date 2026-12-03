"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useState, useSyncExternalStore } from "react";
import { buttonClass } from "@/components/Button";
import { DISCLAIMERS } from "@/lib/compliance";
import { FORMS, goalLabel } from "@/lib/quiz/questions";
import { scoreQuiz, type QuizProduct } from "@/lib/quiz/score";
import { isComplete, loadQuizRaw, storeQuiz, type StoredQuiz } from "@/lib/quiz/storage";
import { formatPrice, stateName } from "@/lib/states";
import { novariType, typeFromSlug } from "@/lib/quiz/type";
import { EmailCapture } from "./EmailCapture";
import { ShareType } from "./ShareType";
import { TypeCard } from "./TypeCard";

export type ResultsProduct = QuizProduct & { fromPrice: number | null };
export type ResultsLab = { slug: string; name: string; price: number | null };
export type SavedResult = { goalTags: string[]; results: { slug: string; reason: string }[]; baselineLab: string | null; state: string | null; profile?: { type: string } | null };

const pad = (n: number) => String(n).padStart(2, "0");
const noop = () => () => {};

export function QuizResults({ products, labs, saved, signedIn }: { products: ResultsProduct[]; labs: ResultsLab[]; saved: SavedResult | null; signedIn: boolean }) {
  const params = useSearchParams();
  // Read sessionStorage once, on the client only.
  const raw = useSyncExternalStore(noop, loadQuizRaw, () => undefined);
  const stored = useMemo<StoredQuiz | null | undefined>(() => {
    if (raw === undefined) return undefined;
    try {
      return raw ? (JSON.parse(raw) as StoredQuiz) : null;
    } catch {
      return null;
    }
  }, [raw]);
  const [savedEmail, setSavedEmail] = useState<string | null>(null);

  const answers = stored?.answers && isComplete(stored.answers) ? stored.answers : null;
  const outcome = useMemo(() => (answers ? scoreQuiz(answers, products) : null), [answers, products]);

  if (stored === undefined) return <div className="mx-auto h-96 max-w-3xl" aria-busy="true" />;

  const view: SavedResult | null = outcome
    ? { goalTags: outcome.goalTags, results: outcome.results, baselineLab: outcome.baselineLab, state: answers!.state }
    : saved;

  if (!view) {
    return (
      <section className="mx-auto max-w-xl px-4 py-16">
        <h1 className="text-3xl">Take the 2-minute quiz first.</h1>
        <p className="mt-3 text-slate">Your results show up here when you finish.</p>
        <Link href="/quiz" className={buttonClass("primary", "mt-6")}>Start the quiz</Link>
      </section>
    );
  }

  const bySlug = new Map(products.map((p) => [p.slug, p]));
  const items = view.results.map((r) => ({ ...r, product: bySlug.get(r.slug) })).filter((r) => r.product);
  const lab = view.baselineLab ? labs.find((l) => l.slug === view.baselineLab) : null;
  const sentTo = savedEmail ?? stored?.savedEmail ?? null;
  const isSaved = !!sentTo || params.get("sent") === "1" || params.get("saved") === "1" || (signedIn && !!saved && !outcome);
  const formNote =
    answers && answers.forms.length < FORMS.length
      ? ` · ${answers.forms.map((f) => FORMS.find((x) => x.id === f)?.label.toLowerCase()).join(", ")}`
      : "";
  const type = answers ? novariType(answers) : saved?.profile ? typeFromSlug(saved.profile.type) : null;

  return (
    <section className="mx-auto max-w-3xl px-4 py-10">
      {type && (
        <div className="mb-10 grid items-start gap-6 md:grid-cols-[1fr_1fr]">
          <TypeCard type={type} className="animate-rise" />
          <div className="animate-rise space-y-3" style={{ animationDelay: "120ms" }}>
            <p className="label text-slate">Your Novari type</p>
            <h2 className="text-2xl">Send it to your friends.</h2>
            <p className="text-slate">See who else is a {type.title.replace(/^The /, "")}. They take the quiz, you compare.</p>
            <ShareType type={type} />
          </div>
        </div>
      )}
      <p className="label text-slate">Your matches</p>
      <h1 className="mt-2 text-3xl md:text-4xl">Worth discussing with a provider</h1>
      <p className="mt-3 text-slate">
        Based on your goals: {view.goalTags.map(goalLabel).join(" + ")}
        {view.state ? `. Filtered for ${stateName(view.state)}${formNote}.` : "."}
      </p>

      {isSaved && (
        <p role="status" className="mt-5 rounded-card border border-tide bg-paper p-4">
          <span className="label text-tide">Saved</span>
          <span className="mt-1 block">
            {params.get("saved") === "1" || (signedIn && !outcome)
              ? "Your results are saved to your account."
              : `Check your inbox${sentTo ? ` at ${sentTo}` : ""}. Tap the link to confirm and keep your results.`}
          </span>
        </p>
      )}

      {outcome?.topGoalEmpty && (
        <p className="mt-5 rounded-card border border-line bg-paper p-4 text-slate">
          No {goalLabel(view.goalTags[0]).toLowerCase()} option fits your state and form choice right now. Here is what does.
        </p>
      )}

      <ol className="mt-6 space-y-4">
        {items.map(({ slug, reason, product }, i) => (
          <li key={slug} className="rounded-card border border-line bg-paper p-5">
            <div className="flex items-start justify-between gap-3">
              <span className="font-mono text-xl font-medium">{pad(i + 1)}</span>
              <span className="font-mono font-medium">{product!.fromPrice != null ? `From ${formatPrice(product!.fromPrice)}` : formatPrice(null)}</span>
            </div>
            <h2 className="mt-2 text-xl">{product!.name}</h2>
            <p className="mt-1">{reason}</p>
            <p className="mt-1 text-sm text-slate">{product!.summary}</p>
            {product!.requiredLabs.length > 0 && (
              <p className="mt-3 text-sm">
                <span className="label text-slate">Labs first</span>{" "}
                {product!.requiredLabs.map((l, j) => (
                  <span key={l.slug}>
                    {j > 0 && ", "}
                    <Link href={`/labs/${l.slug}`} className="underline underline-offset-4">{l.name}</Link>
                  </span>
                ))}
              </p>
            )}
            <Link href={`/shop/${product!.categorySlug}/${slug}`} className={buttonClass("ghost", "mt-4 w-full sm:w-auto")}>
              See details and start
            </Link>
          </li>
        ))}
      </ol>

      {lab && (
        <div className="mt-6 rounded-card border border-line bg-paper p-5">
          <p className="label text-slate">Start with a baseline</p>
          <h2 className="mt-2 text-lg">{lab.name}</h2>
          <p className="mt-1 text-slate">No blood work from the last 12 months on hand? A baseline panel gives your provider real numbers to work from.</p>
          <div className="mt-3 flex items-center justify-between">
            <span className="font-mono font-medium">{formatPrice(lab.price)}</span>
            <Link href={`/labs/${lab.slug}`} className="font-medium underline underline-offset-4">See the panel</Link>
          </div>
        </div>
      )}

      {!isSaved && answers && (
        <div className="mt-8 rounded-card border border-midnight bg-paper p-5">
          <h2 className="text-xl">Keep these results.</h2>
          <p className="mt-1 text-slate">Get a copy by email and save them to a free account.</p>
          <div className="mt-4">
            <EmailCapture
              compact
              answers={answers}
              onSaved={(email) => {
                storeQuiz({ ...(stored as StoredQuiz), savedEmail: email });
                setSavedEmail(email);
              }}
            />
          </div>
        </div>
      )}

      <div className="mt-8 space-y-2 text-sm text-slate">
        <p>These are options to talk through with a provider, not medical advice. The provider decides what fits after a clinical evaluation.</p>
        <p>{DISCLAIMERS.product}</p>
      </div>
      <Link href="/quiz?retake=1" className="mt-6 inline-flex min-h-tap items-center font-medium underline underline-offset-4">
        Retake the quiz
      </Link>
    </section>
  );
}
