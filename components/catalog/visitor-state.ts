"use client";

import { useSyncExternalStore } from "react";
import { isStateCode, STATE_COOKIE } from "@/lib/states";

const EVENT = "novari:state";

function read(): string | null {
  const m = document.cookie.match(new RegExp(`(?:^|; )${STATE_COOKIE}=([A-Z]{2})`));
  return m && isStateCode(m[1]) ? m[1] : null;
}

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  return () => window.removeEventListener(EVENT, cb);
}

/** The visitor's state, from a first-party cookie. null until chosen (and during server render). */
export function useVisitorState(): string | null {
  return useSyncExternalStore(subscribe, read, () => null);
}

/** True once the component is hydrated, so state-dependent UI can avoid flashing the wrong thing. */
export function useHydrated(): boolean {
  return useSyncExternalStore(subscribe, () => true, () => false);
}

export function setVisitorState(code: string) {
  if (!isStateCode(code)) return;
  document.cookie = `${STATE_COOKIE}=${code}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
  window.dispatchEvent(new Event(EVENT));
}
