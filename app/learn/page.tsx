import type { Metadata } from "next";
import { PlaceholderPage } from "@/components/PlaceholderPage";

export const metadata: Metadata = { title: "Ask Novari", description: "Ask questions and get answers from our research library." };

export default function LearnPage() {
  return <PlaceholderPage label="Learn" title="Ask Novari." body="Ask about the research, the process, and what fits a goal. Every answer cites its sources." phase={4} />;
}
