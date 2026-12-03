"use client";

import { useState } from "react";
import { ButtonLink } from "@/components/Button";
import { CheckInForm } from "@/components/tracker/CheckInForm";
import type { ScoreKey } from "@/lib/tracker/checkin";

type Props = { initial?: Partial<Record<ScoreKey, number>> & { note?: string | null; extra?: Record<string, string> | null }; done: boolean };

export function Day30CheckIn({ initial, done }: Props) {
  const [saved, setSaved] = useState(done);
  return (
    <div className="space-y-6">
      <CheckInForm kind="day30" initial={initial} submitLabel="Save 30-day check-in" variant={saved ? "secondary" : "primary"} onSaved={() => setSaved(true)} />
      {saved && (
        <div className="rounded-card border-l-4 border-tide bg-paper p-5">
          <p className="font-medium">Saved. Your summary is ready to share with your provider.</p>
          <ButtonLink href="/app/summary" variant="primary" className="mt-3">View summary</ButtonLink>
        </div>
      )}
    </div>
  );
}
