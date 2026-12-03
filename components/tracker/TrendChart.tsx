"use client";

import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export type Marker = { at: number; label: string; kind: "start" | "end" };

type Props = {
  title: string;
  unit?: string;
  points: { at: number; value: number }[];
  from: number;
  to: number;
  markers: Marker[];
  domain?: [number, number];
};

const fmt = (t: number) => new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" }).format(t);

export function TrendChart({ title, unit, points, from, to, markers, domain }: Props) {
  const latest = points.at(-1);
  const summary = points.length
    ? `${title}: ${points.length} entries. Latest ${latest!.value}${unit ? ` ${unit}` : ""} on ${fmt(latest!.at)}.`
    : `${title}: no entries in this range.`;
  return (
    <figure className="rounded-card bg-paper p-4">
      <figcaption className="flex items-baseline justify-between gap-2">
        <span className="font-semibold">{title}</span>
        <span className="font-mono text-sm text-slate">
          {latest ? `${latest.value}${unit ? ` ${unit}` : ""}` : "No data"}
        </span>
      </figcaption>
      <div role="img" aria-label={summary} className="mt-2 h-40">
        {points.length > 0 ? (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={points} margin={{ top: 8, right: 8, bottom: 0, left: -24 }}>
              <CartesianGrid stroke="var(--line)" vertical={false} />
              <XAxis dataKey="at" type="number" scale="time" domain={[from, to]} tickFormatter={fmt} tick={{ fontSize: 11, fill: "var(--slate)" }} tickCount={4} />
              <YAxis domain={domain ?? ["auto", "auto"]} allowDecimals={false} tick={{ fontSize: 11, fill: "var(--slate)" }} width={48} />
              <Tooltip labelFormatter={(v) => fmt(Number(v))} formatter={(v) => [`${v}${unit ? ` ${unit}` : ""}`, title]} />
              {markers.map((m, i) => (
                <ReferenceLine key={i} x={m.at} stroke={m.kind === "start" ? "var(--tide)" : "var(--slate)"} strokeDasharray={m.kind === "end" ? "4 4" : undefined} strokeWidth={2} />
              ))}
              <Line type="monotone" dataKey="value" stroke="var(--midnight)" strokeWidth={2} dot={{ r: 2 }} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <p className="grid h-full place-items-center text-sm text-slate">Nothing logged in this range yet.</p>
        )}
      </div>
    </figure>
  );
}
