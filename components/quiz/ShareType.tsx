"use client";

import { useState, useSyncExternalStore } from "react";
import { buttonClass } from "@/components/Button";
import type { NovariType } from "@/lib/quiz/type";

const noop = () => () => {};

export function shareUrl(origin: string, slug: string) {
  return `${origin}/quiz/type/${slug}?utm_source=friend&utm_medium=share&utm_campaign=quiz_type`;
}

/** Send your type to friends: the phone's share sheet, a text, or a copied link. */
export function ShareType({ type, dark = false }: { type: NovariType; dark?: boolean }) {
  const [copied, setCopied] = useState(false);
  const origin = useSyncExternalStore(noop, () => window.location.origin, () => "");
  const url = shareUrl(origin, type.slug);
  const text = `I got ${type.title} on the Novari quiz. What are you?`;
  // Known only in the browser; false during server render so hydration matches.
  const canShare = useSyncExternalStore(noop, () => typeof navigator.share === "function", () => false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${text} ${url}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {}
  };

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        {canShare ? (
          <button type="button" onClick={() => navigator.share({ title: type.title, text, url }).catch(() => {})} className={buttonClass(dark ? "ghost-dark" : "secondary", "col-span-2")}>
            Send to friends
          </button>
        ) : null}
        <a href={`sms:?&body=${encodeURIComponent(`${text} ${url}`)}`} className={buttonClass(dark ? "ghost-dark" : "ghost")}>
          Text a friend
        </a>
        <button type="button" onClick={copy} className={buttonClass(dark ? "ghost-dark" : "ghost")}>
          {copied ? "Link copied" : "Copy link"}
        </button>
      </div>
      <p role="status" className="sr-only">{copied ? "Link copied" : ""}</p>
      <p className={`text-sm ${dark ? "text-paper/70" : "text-slate"}`}>Your friends only see your type, never your answers or matches.</p>
    </div>
  );
}
