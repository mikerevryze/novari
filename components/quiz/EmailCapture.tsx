"use client";

import Link from "next/link";
import { useId, useState, useTransition } from "react";
import { saveQuizResults } from "@/app/quiz/actions";
import { buttonClass } from "@/components/Button";
import type { QuizAnswers } from "@/lib/quiz/questions";
import { SMS_CONSENT_TEXT } from "@/lib/sms/copy";

type Props = {
  answers: QuizAnswers;
  onSaved: (email: string) => void;
  /** Renders the "Skip" link when provided. */
  onSkip?: () => void;
  compact?: boolean;
};

export function EmailCapture({ answers, onSaved, onSkip, compact = false }: Props) {
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [optIn, setOptIn] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const emailId = useId();
  const phoneId = useId();
  const consentId = useId();
  const errId = useId();

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    start(async () => {
      const res = await saveQuizResults({ answers, email, phone, marketingOptIn: optIn });
      if (res.ok) onSaved(res.email);
      else setError(res.error);
    });
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <div>
        <label htmlFor={emailId} className={compact ? "font-medium" : "label text-slate"}>
          Email
        </label>
        <input
          id={emailId}
          type="email"
          inputMode="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-invalid={!!error}
          aria-describedby={error ? errId : undefined}
          placeholder="you@example.com"
          className="mt-2 block min-h-tap w-full rounded-button border border-line bg-paper px-4 text-lg"
        />
      </div>

      <div>
        <label htmlFor={phoneId} className={compact ? "font-medium" : "label text-slate"}>
          Mobile number
        </label>
        <input
          id={phoneId}
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          required
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          aria-invalid={!!error}
          aria-describedby={`${consentId}${error ? ` ${errId}` : ""}`}
          placeholder="(555) 555-0123"
          className="mt-2 block min-h-tap w-full rounded-button border border-line bg-paper px-4 text-lg"
        />
        <p id={consentId} className="mt-2 text-xs text-slate">{SMS_CONSENT_TEXT}</p>
        {error && (
          <p id={errId} role="alert" className="mt-2 text-flare">
            {error}
          </p>
        )}
      </div>

      <label className="flex min-h-tap cursor-pointer items-start gap-3 text-sm">
        <input type="checkbox" checked={optIn} onChange={(e) => setOptIn(e.target.checked)} className="mt-1 size-5 accent-midnight" />
        <span>Send me tips and member offers too. Unsubscribe anytime.</span>
      </label>

      <button type="submit" disabled={pending} className={buttonClass("primary", "w-full text-lg")}>
        {pending ? "Saving…" : "Email my results"}
      </button>

      <p className="text-sm text-slate">
        No password. We save your email, number, goals, type, matches and plan preferences (timing and what matters to you), not your other answers. By continuing you agree to our{" "}
        <Link href="/legal/terms" className="underline">Terms</Link> and{" "}
        <Link href="/legal/privacy" className="underline">Privacy policy</Link>.
      </p>

      {onSkip && (
        <button type="button" onClick={onSkip} className="inline-flex min-h-tap w-full items-center justify-center font-medium text-slate underline underline-offset-4">
          Skip and see my results
        </button>
      )}
    </form>
  );
}
