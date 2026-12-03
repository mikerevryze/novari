"use client";

import { useId, useState, useTransition } from "react";
import { saveProtocolItem } from "@/app/app/actions";
import { buttonClass } from "@/components/Button";

export type ProductOption = { slug: string; name: string; category: string };
export type ProtocolDraft = {
  id?: string;
  productSlug: string | null;
  customName: string | null;
  doseLabel: string;
  daysOfWeek: number[];
  times: string[];
  startDate: string;
  endDate: string | null;
};

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function ProtocolForm({ products, initial, today, onDone }: { products: ProductOption[]; initial?: ProtocolDraft; today: string; onDone?: () => void }) {
  const [source, setSource] = useState<"catalog" | "custom">(initial && !initial.productSlug ? "custom" : "catalog");
  const [productSlug, setProductSlug] = useState(initial?.productSlug ?? "");
  const [customName, setCustomName] = useState(initial?.customName ?? "");
  const [doseLabel, setDoseLabel] = useState(initial?.doseLabel ?? "");
  const [days, setDays] = useState<number[]>(initial?.daysOfWeek ?? [0, 1, 2, 3, 4, 5, 6]);
  const [times, setTimes] = useState<string[]>(initial?.times ?? ["08:00"]);
  const [startDate, setStartDate] = useState(initial?.startDate ?? today);
  const [endDate, setEndDate] = useState(initial?.endDate ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const id = useId();
  const categories = [...new Set(products.map((p) => p.category))];

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    start(async () => {
      const r = await saveProtocolItem({
        id: initial?.id,
        productSlug: source === "catalog" ? productSlug || undefined : undefined,
        customName: source === "custom" ? customName : undefined,
        doseLabel,
        daysOfWeek: days,
        times,
        startDate,
        endDate: endDate || null,
      });
      if (!r.ok) return setError(r.error);
      onDone?.();
    });
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <fieldset>
        <legend className="font-medium">What is it?</legend>
        <div role="radiogroup" className="mt-2 grid grid-cols-2 gap-2">
          {(["catalog", "custom"] as const).map((s) => (
            <button
              key={s}
              type="button"
              role="radio"
              aria-checked={source === s}
              onClick={() => setSource(s)}
              className={`min-h-tap rounded-button border px-3 font-medium ${source === s ? "border-midnight bg-midnight text-paper" : "border-line bg-paper"}`}
            >
              {s === "catalog" ? "From novari" : "Something else"}
            </button>
          ))}
        </div>
        <div className="mt-3">
          {source === "catalog" ? (
            <>
              <label htmlFor={`${id}-p`} className="sr-only">Product</label>
              <select id={`${id}-p`} value={productSlug} onChange={(e) => setProductSlug(e.target.value)} className="block min-h-tap w-full rounded-button border border-line bg-paper px-3">
                <option value="">Choose a product</option>
                {categories.map((c) => (
                  <optgroup key={c} label={c}>
                    {products.filter((p) => p.category === c).map((p) => (
                      <option key={p.slug} value={p.slug}>{p.name}</option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </>
          ) : (
            <>
              <label htmlFor={`${id}-n`} className="sr-only">Name</label>
              <input id={`${id}-n`} value={customName} onChange={(e) => setCustomName(e.target.value)} maxLength={100} placeholder="Name, for example magnesium" className="block min-h-tap w-full rounded-button border border-line bg-paper px-4" />
            </>
          )}
        </div>
      </fieldset>

      <div>
        <label htmlFor={`${id}-d`} className="font-medium">As written on your prescription</label>
        <p id={`${id}-dh`} className="text-sm text-slate">Copy the dose and directions from your label. novari never suggests a dose.</p>
        <input id={`${id}-d`} aria-describedby={`${id}-dh`} value={doseLabel} onChange={(e) => setDoseLabel(e.target.value)} maxLength={200} className="mt-2 block min-h-tap w-full rounded-button border border-line bg-paper px-4" />
      </div>

      <fieldset>
        <legend className="font-medium">Days</legend>
        <div className="mt-2 grid grid-cols-7 gap-1">
          {DAYS.map((d, i) => {
            const on = days.includes(i);
            return (
              <button key={d} type="button" aria-pressed={on} onClick={() => setDays((x) => (on ? x.filter((y) => y !== i) : [...x, i]))} className={`min-h-tap rounded-button border text-sm font-medium ${on ? "border-midnight bg-midnight text-paper" : "border-line bg-paper"}`}>
                {d}
              </button>
            );
          })}
        </div>
      </fieldset>

      <fieldset>
        <legend className="font-medium">Times</legend>
        <ul className="mt-2 space-y-2">
          {times.map((t, i) => (
            <li key={i} className="flex gap-2">
              <label htmlFor={`${id}-t${i}`} className="sr-only">Time {i + 1}</label>
              <input id={`${id}-t${i}`} type="time" value={t} onChange={(e) => setTimes((x) => x.map((y, j) => (j === i ? e.target.value : y)))} className="block min-h-tap flex-1 rounded-button border border-line bg-paper px-4 font-mono" />
              {times.length > 1 && (
                <button type="button" onClick={() => setTimes((x) => x.filter((_, j) => j !== i))} className={buttonClass("ghost", "px-4")}>
                  Remove<span className="sr-only"> time {i + 1}</span>
                </button>
              )}
            </li>
          ))}
        </ul>
        {times.length < 6 && (
          <button type="button" onClick={() => setTimes((x) => [...x, "20:00"])} className="mt-2 min-h-tap font-medium underline underline-offset-4">
            Add a time
          </button>
        )}
      </fieldset>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor={`${id}-s`} className="font-medium">Start date</label>
          <input id={`${id}-s`} type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="mt-2 block min-h-tap w-full rounded-button border border-line bg-paper px-3 font-mono" />
        </div>
        <div>
          <label htmlFor={`${id}-e`} className="font-medium">End date <span className="font-normal text-slate">(optional)</span></label>
          <input id={`${id}-e`} type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="mt-2 block min-h-tap w-full rounded-button border border-line bg-paper px-3 font-mono" />
        </div>
      </div>

      {error && <p role="alert" className="text-flare">{error}</p>}
      <button type="submit" disabled={pending} className={buttonClass("primary", "w-full")}>
        {pending ? "Saving…" : initial?.id ? "Save changes" : "Add to protocol"}
      </button>
    </form>
  );
}
