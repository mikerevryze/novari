import type { Metadata } from "next";
import { QuizFlow } from "@/components/quiz/QuizFlow";
import { getProducts } from "@/lib/catalog/repo";
import { toQuizProduct } from "@/lib/quiz/products";

export const metadata: Metadata = {
  title: "2-minute quiz",
  description: "Answer 9 quick questions about your goals and see up to 3 options worth discussing with a provider.",
};

export default async function QuizPage() {
  const products = (await getProducts()).map(toQuizProduct);
  return <QuizFlow products={products} />;
}
