import type { Metadata } from "next";
import { PlaceholderPage } from "@/components/PlaceholderPage";

export const metadata: Metadata = { title: "2-minute quiz", description: "Answer 9 questions and see what to discuss with a provider." };

export default function QuizPage() {
  return <PlaceholderPage label="Quiz" title="A 2-minute quiz." body="Answer 9 short questions. See up to 3 options worth discussing with a provider." phase={3} />;
}
