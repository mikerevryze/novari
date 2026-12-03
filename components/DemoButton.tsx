"use client";

import { useState, useTransition } from "react";
import { startDemo } from "@/app/demo/actions";
import { buttonClass } from "@/components/Button";

export function DemoButton() {
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <div>
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const r = await startDemo(Intl.DateTimeFormat().resolvedOptions().timeZone);
            if (r && !r.ok) setError(r.error);
          })
        }
        className={buttonClass("primary", "w-full sm:w-auto")}
      >
        {pending ? "Setting up your demo…" : "Open the demo"}
      </button>
      {error && <p role="alert" className="mt-3 text-flare">{error}</p>}
    </div>
  );
}
