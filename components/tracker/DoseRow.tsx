"use client";

import { useTransition } from "react";
import { logDose } from "@/app/app/actions";
import { buttonClass } from "@/components/Button";

type Props = {
  itemId: string;
  name: string;
  doseLabel: string;
  timeLabel: string;
  scheduledFor: string;
  log: { status: "taken" | "skipped" | "late"; at: string | null } | null;
};

export function DoseRow({ itemId, name, doseLabel, timeLabel, scheduledFor, log }: Props) {
  const [pending, start] = useTransition();
  const act = (a: "taken" | "skipped" | "undo") => start(async () => void (await logDose(itemId, scheduledFor, a)));

  return (
    <li className="flex flex-wrap items-center gap-3 py-4">
      <div className="min-w-0 flex-1">
        <p className="font-mono text-sm text-slate">{timeLabel}</p>
        <p className="font-semibold">{name}</p>
        <p className="text-sm text-slate">{doseLabel}</p>
      </div>
      {log ? (
        <div className="flex items-center gap-2">
          <span className={`label rounded-full px-3 py-1 ${log.status === "skipped" ? "bg-mist text-slate" : "bg-tide text-paper"}`}>
            {log.status === "skipped" ? "Skipped" : log.status === "late" ? `Logged late${log.at ? ` ${log.at}` : ""}` : `Logged${log.at ? ` ${log.at}` : ""}`}
          </span>
          <button type="button" disabled={pending} onClick={() => act("undo")} className="min-h-tap px-2 text-sm text-slate underline underline-offset-4">
            Undo<span className="sr-only"> {name} {timeLabel}</span>
          </button>
        </div>
      ) : (
        <div className="flex gap-2">
          <button type="button" disabled={pending} onClick={() => act("skipped")} className={buttonClass("ghost", "px-4")}>
            Skip<span className="sr-only"> {name} {timeLabel}</span>
          </button>
          <button type="button" disabled={pending} onClick={() => act("taken")} className={buttonClass("secondary", "px-5")}>
            Log<span className="sr-only"> {name} {timeLabel}</span>
          </button>
        </div>
      )}
    </li>
  );
}
