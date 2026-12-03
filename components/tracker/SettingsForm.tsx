"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useState, useTransition } from "react";
import { finishWelcome, saveSettings } from "@/app/app/actions";
import { buttonClass } from "@/components/Button";
import { SMS_CONSENT_TEXT } from "@/lib/sms/copy";
import { US_STATES } from "@/lib/states";

export const TIME_ZONES = [
  ["America/New_York", "Eastern"],
  ["America/Chicago", "Central"],
  ["America/Denver", "Mountain"],
  ["America/Phoenix", "Arizona"],
  ["America/Los_Angeles", "Pacific"],
  ["America/Anchorage", "Alaska"],
  ["Pacific/Honolulu", "Hawaii"],
] as const;

type Props = {
  /** Welcome step: "Continue" saves and moves on to the protocol, with a skip option. */
  welcome?: boolean;
  initial: { name: string; state: string; timezone: string; phone: string; smsEnabled: boolean; checkInTime: string };
};

const input = "mt-2 block min-h-tap w-full rounded-button border border-line bg-paper px-4";

export function SettingsForm({ initial, welcome = false }: Props) {
  const [v, setV] = useState(initial);
  const router = useRouter();
  // On the welcome step, start from the phone's own time zone when it's one we list.
  useEffect(() => {
    if (!welcome) return;
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    // The browser's zone is only known after hydration, so this has to run in an effect.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (TIME_ZONES.some(([z]) => z === tz)) setV((x) => ({ ...x, timezone: tz }));
  }, [welcome]);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();
  const id = useId();
  const set = <K extends keyof typeof v>(k: K, value: (typeof v)[K]) => {
    setSaved(false);
    setV((x) => ({ ...x, [k]: value }));
  };
  const zones = TIME_ZONES.some(([z]) => z === v.timezone) ? TIME_ZONES : [[v.timezone, v.timezone] as const, ...TIME_ZONES];

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        start(async () => {
          const r = welcome ? await finishWelcome(v) : await saveSettings(v);
          if (!r.ok) return setError(r.error);
          if (welcome) return router.push("/app/protocol");
          setSaved(true);
        });
      }}
      className="space-y-8"
    >
      <fieldset className="space-y-4">
        <legend className="text-xl font-semibold">{welcome ? "About you" : "Profile"}</legend>
        <div>
          <label htmlFor={`${id}-name`} className="font-medium">First name</label>
          <input id={`${id}-name`} autoComplete="given-name" value={v.name} maxLength={100} onChange={(e) => set("name", e.target.value)} className={input} />
        </div>
        <div>
          <label htmlFor={`${id}-state`} className="font-medium">State you live in</label>
          <select id={`${id}-state`} value={v.state} onChange={(e) => set("state", e.target.value)} className={input}>
            <option value="">Select</option>
            {US_STATES.map((s) => (
              <option key={s.code} value={s.code}>{s.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={`${id}-tz`} className="font-medium">Time zone</label>
          <select id={`${id}-tz`} value={v.timezone} onChange={(e) => set("timezone", e.target.value)} className={input}>
            {zones.map(([z, label]) => (
              <option key={z} value={z}>{label}</option>
            ))}
          </select>
        </div>
      </fieldset>

      <fieldset id="texts" className="scroll-mt-20 space-y-4">
        <legend className="text-xl font-semibold">Text reminders</legend>
        <p className="text-slate">
          Get a text when a dose is due and for your daily check-in. Reply <span className="font-mono">1</span> for taken, <span className="font-mono">2</span> for skipped, or five numbers like <span className="font-mono">4 3 5 4 2</span> to check in. It updates your log here automatically.
        </p>
        <div>
          <label htmlFor={`${id}-phone`} className="font-medium">Mobile number</label>
          <input
            id={`${id}-phone`}
            type="tel"
            inputMode="tel"
            autoComplete="tel-national"
            placeholder="(555) 555-0123"
            value={v.phone}
            onChange={(e) => set("phone", e.target.value)}
            aria-describedby={`${id}-consent`}
            className={input}
          />
          <p id={`${id}-consent`} className="mt-2 text-sm text-slate">{SMS_CONSENT_TEXT}</p>
        </div>
        <label className="flex min-h-tap items-center gap-3">
          <input type="checkbox" checked={v.smsEnabled} onChange={(e) => set("smsEnabled", e.target.checked)} className="size-5 accent-midnight" />
          <span className="font-medium">Send me text reminders</span>
        </label>
        <div>
          <label htmlFor={`${id}-checkin`} className="font-medium">Daily check-in time</label>
          <input id={`${id}-checkin`} type="time" value={v.checkInTime} onChange={(e) => set("checkInTime", e.target.value)} className={`${input} max-w-48`} />
        </div>
        <p className="text-sm text-slate">Texts never name a product or condition. Reply STOP anytime to opt out.</p>
      </fieldset>

      {error && <p role="alert" className="text-flare">{error}</p>}
      <div className="flex items-center gap-3">
        <button type="submit" disabled={pending} className={buttonClass("primary", "flex-1 sm:flex-none")}>
          {pending ? "Saving…" : welcome ? "Continue" : "Save settings"}
        </button>
        {welcome && (
          <button
            type="button"
            disabled={pending}
            onClick={() => start(async () => {
              await finishWelcome(null);
              router.push("/app/protocol");
            })}
            className="min-h-tap px-3 text-slate underline underline-offset-4"
          >
            Skip for now
          </button>
        )}
        {saved && <span role="status" className="label text-tide">Saved</span>}
      </div>
    </form>
  );
}
