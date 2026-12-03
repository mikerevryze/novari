import type { Metadata } from "next";
import { and, desc, eq } from "drizzle-orm";
import { io } from "next/cache";
import { Suspense } from "react";
import { auth } from "@/auth";
import { QuizResults, type SavedResult } from "@/components/quiz/QuizResults";
import { getLabPanels, getProducts } from "@/lib/catalog/repo";
import { db } from "@/lib/db";
import { quizResults } from "@/lib/db/schema";
import { toQuizProduct } from "@/lib/quiz/products";

export const metadata: Metadata = {
  title: "Your quiz results",
  description: "Options worth discussing with a provider, based on your goals.",
  robots: { index: false },
};

export default function ResultsPage() {
  return (
    <Suspense fallback={<div className="mx-auto h-96 max-w-3xl" aria-busy="true" />}>
      <Results />
    </Suspense>
  );
}

async function Results() {
  // auth() reads random values; keep it out of the prerendered shell.
  await io();
  const [products, labs, session] = await Promise.all([getProducts(), getLabPanels(), auth()]);
  let saved: SavedResult | null = null;
  const userId = session?.user?.id;
  if (userId) {
    const [row] = await db()
      .select({ goalTags: quizResults.goalTags, results: quizResults.results, baselineLab: quizResults.baselineLab, state: quizResults.state, profile: quizResults.profile })
      .from(quizResults)
      .where(and(eq(quizResults.userId, userId)))
      .orderBy(desc(quizResults.createdAt))
      .limit(1);
    saved = row ?? null;
  }
  const slim = products.map((p) => ({
    ...toQuizProduct(p),
    fromPrice: p.variants.reduce<number | null>((m, v) => (v.price != null && (m == null || v.price < m) ? v.price : m), null),
  }));
  return (
    <QuizResults
      products={slim}
      labs={labs.map((l) => ({ slug: l.slug, name: l.name, price: l.price }))}
      saved={saved}
      signedIn={!!userId}
    />
  );
}
