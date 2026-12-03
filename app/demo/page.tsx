import type { Metadata } from "next";
import { DemoButton } from "@/components/DemoButton";

export const metadata: Metadata = {
  title: "Member app demo",
  description: "Try the novari member tracker with sample data.",
  robots: { index: false, follow: false },
};

const POINTS = [
  ["Today", "Your 30-day cycle, today's doses and a 15-second check-in."],
  ["Texts", "Reply 1 when you take a dose, or five numbers to check in. The log updates itself."],
  ["Insights", "Six weeks of check-ins and measurements, with markers where each item started."],
  ["Summary", "A one-page 30-day summary to save as a PDF for your provider."],
] as const;

export default function DemoPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <p className="label text-slate">Demo</p>
      <h1 className="mt-2 text-4xl">See the member app.</h1>
      <p className="mt-4 text-lg text-slate">
        We&apos;ll set up a sample member, Alex, with about six weeks of made-up history. Nothing here is real health data, and the demo account deletes itself after a day.
      </p>
      <ul className="mt-8 space-y-4">
        {POINTS.map(([t, d]) => (
          <li key={t} className="rounded-card bg-paper p-4">
            <p className="font-semibold">{t}</p>
            <p className="mt-1 text-slate">{d}</p>
          </li>
        ))}
      </ul>
      <div className="mt-8">
        <DemoButton />
      </div>
    </div>
  );
}
