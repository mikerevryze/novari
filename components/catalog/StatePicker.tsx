"use client";

import { useId } from "react";
import { stateName, US_STATES } from "@/lib/states";
import { setVisitorState, useHydrated, useVisitorState } from "./visitor-state";

/** Dropdown that saves the visitor's state in a cookie. `prompt` renders the first-visit card. */
export function StatePicker({ prompt = false }: { prompt?: boolean }) {
  const state = useVisitorState();
  const hydrated = useHydrated();
  const id = useId();

  const select = (
    <select
      id={id}
      value={state ?? ""}
      onChange={(e) => setVisitorState(e.target.value)}
      className="min-h-tap w-full rounded-button border border-line bg-paper px-3 font-medium sm:w-64"
    >
      <option value="" disabled>
        Choose your state
      </option>
      {US_STATES.map((s) => (
        <option key={s.code} value={s.code}>
          {s.name}
        </option>
      ))}
    </select>
  );

  if (prompt && hydrated && !state) {
    return (
      <div className="rounded-card border border-midnight bg-paper p-5" role="region" aria-label="Choose your state">
        <p className="label text-slate">Step 01</p>
        <label htmlFor={id} className="mt-2 block font-heading text-xl font-semibold">
          Where do you live?
        </label>
        <p className="mt-1 text-slate">Availability varies by state. Pick yours to see what a provider can prescribe there.</p>
        <div className="mt-4">{select}</div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
      <label htmlFor={id} className="label text-slate">
        Your state
      </label>
      {select}
      {hydrated && state && <span className="sr-only">Showing availability for {stateName(state)}</span>}
    </div>
  );
}
