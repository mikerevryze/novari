"use client";

import { useId, useState, useTransition } from "react";
import { sendSignInLink } from "@/app/signin/actions";
import { buttonClass } from "@/components/Button";

export function SignInForm({ next }: { next: string }) {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [pending, start] = useTransition();
  const id = useId();

  if (sent)
    return (
      <div role="status" className="rounded-card border border-line bg-paper p-5">
        <p className="font-semibold">Check your email.</p>
        <p className="mt-1 text-slate">We sent a sign-in link to {email}. It works for 24 hours.</p>
      </div>
    );

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        start(async () => {
          const r = await sendSignInLink({ email, next });
          if (r.ok) setSent(true);
          else setError(r.error);
        });
      }}
      className="space-y-4"
    >
      <div>
        <label htmlFor={id} className="label text-slate">Email</label>
        <input
          id={id}
          type="email"
          inputMode="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-invalid={!!error}
          placeholder="you@example.com"
          className="mt-2 block min-h-tap w-full rounded-button border border-line bg-paper px-4 text-lg"
        />
        {error && <p role="alert" className="mt-2 text-flare">{error}</p>}
      </div>
      <button type="submit" disabled={pending} className={buttonClass("primary", "w-full")}>
        {pending ? "Sending…" : "Email me a sign-in link"}
      </button>
    </form>
  );
}
