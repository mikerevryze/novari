import { z } from "zod";

export const METRICS = {
  sleep_minutes: { label: "Sleep", unit: "min", min: 0, max: 1440 },
  resting_hr: { label: "Resting heart rate", unit: "bpm", min: 20, max: 250 },
  hrv: { label: "HRV", unit: "ms", min: 0, max: 400 },
  steps: { label: "Steps", unit: "steps", min: 0, max: 200000 },
  weight: { label: "Weight", unit: "lb", min: 40, max: 1000 },
  workout_minutes: { label: "Workout", unit: "min", min: 0, max: 1440 },
  body_fat: { label: "Body fat", unit: "%", min: 1, max: 80 },
} as const;

export type MetricType = keyof typeof METRICS;
export const METRIC_TYPES = Object.keys(METRICS) as MetricType[];

export const metricRecord = z
  .object({
    type: z.enum(METRIC_TYPES as [MetricType, ...MetricType[]]),
    value: z.number().finite(),
    unit: z.string().min(1).max(16).optional(),
    recordedAt: z.iso.datetime({ offset: true }),
    source: z.enum(["manual", "apple_health", "health_connect"]).default("manual"),
  })
  .refine((r) => r.value >= METRICS[r.type].min && r.value <= METRICS[r.type].max, { message: "value out of range" });

export const metricBatch = z.object({ records: z.array(metricRecord).min(1).max(500) });
