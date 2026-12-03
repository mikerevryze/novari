import type { Metadata } from "next";
import { Suspense } from "react";
import { Day30CheckIn } from "@/components/tracker/Day30CheckIn";
import { getCheckIns } from "@/lib/tracker/repo";
import { requireMember } from "@/lib/tracker/session";
import { localDate } from "@/lib/tracker/time";

export const metadata: Metadata = { title: "30-day check-in" };

export default function Day30Page() {
  return (
    <>
      <h1 className="text-3xl">Your 30-day check-in.</h1>
      <p className="mt-2 text-slate">A quick look back. Afterward you get a summary to save as a PDF and share with your provider.</p>
      <Suspense fallback={<div className="h-96" aria-busy="true" />}>
        <Form />
      </Suspense>
    </>
  );
}

async function Form() {
  const me = await requireMember("/app/check-in");
  const today = localDate(me.timezone);
  const existing = (await getCheckIns(me.id, today)).find((c) => c.kind === "day30");
  return (
    <div className="mt-6">
      <Day30CheckIn
        done={!!existing}
        initial={existing ? { ...existing, extra: (existing.extra as Record<string, string> | null) ?? null } : undefined}
      />
    </div>
  );
}
