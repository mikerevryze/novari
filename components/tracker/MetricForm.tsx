"use client";

import { useId, useState, useTransition } from "react";
import { addMetric } from "@/app/app/actions";
import { buttonClass } from "@/components/Button";
import { METRICS, METRIC_TYPES, type MetricType } from "@/lib/tracker/metrics";

export function MetricForm({ today }: { today: string }) {
  const [type, setType] = useState<MetricType>("weight");
  const [value, setValue] = useState("");
  const [date, setDate] = useState(today);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const id = useId();

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await addMetric({ type, value: Number(value), date });
          setMsg(r.ok ? { ok: true, text: "Saved" } : { ok: false, text: r.error });
          if (r.ok) setValue("");
        });
      }}
      className="grid gap-3 sm:grid-cols-[1fr_8rem_10rem_auto] sm:items-end"
    >
      <div>
        <label htmlFor={`${id}-t`} className="text-sm font-medium">Measurement</label>
        <select id={`${id}-t`} value={type} onChange={(e) => setType(e.target.value as MetricType)} className="mt-1 block min-h-tap w-full rounded-button border border-line bg-paper px-3">
          {METRIC_TYPES.map((t) => (
            <option key={t} value={t}>{METRICS[t].label} ({METRICS[t].unit})</option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor={`${id}-v`} className="text-sm font-medium">Value</label>
        <input id={`${id}-v`} inputMode="decimal" value={value} onChange={(e) => setValue(e.target.value)} className="mt-1 block min-h-tap w-full rounded-button border border-line bg-paper px-3 font-mono" />
      </div>
      <div>
        <label htmlFor={`${id}-d`} className="text-sm font-medium">Date</label>
        <input id={`${id}-d`} type="date" value={date} onChange={(e) => setDate(e.target.value)} className="mt-1 block min-h-tap w-full rounded-button border border-line bg-paper px-3 font-mono" />
      </div>
      <button type="submit" disabled={pending || !value} className={buttonClass("secondary")}>Add</button>
      {msg && (
        <p role={msg.ok ? "status" : "alert"} className={`sm:col-span-4 ${msg.ok ? "label text-tide" : "text-flare"}`}>{msg.text}</p>
      )}
    </form>
  );
}
