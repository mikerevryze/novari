import type { Metadata } from "next";
import { QuizFlow } from "@/components/quiz/QuizFlow";
import { getProducts } from "@/lib/catalog/repo";
import { toQuizProduct } from "@/lib/quiz/products";

export const metadata: Metadata = {
  title: "What's your Novari type?",
  description: "A 2-minute quiz. Get your Novari type, up to 3 options worth discussing with a provider, and a card to share with friends.",
};

export default async function QuizPage() {
  const products = (await getProducts()).map(toQuizProduct);
  return <QuizFlow products={products} />;
}
