"use client";

import { useId, useState, useTransition } from "react";
import { deleteAccount } from "@/app/app/actions";
import { buttonClass } from "@/components/Button";

export function DeleteAccount() {
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const id = useId();
  if (!open)
    return (
      <button type="button" onClick={() => setOpen(true)} className={buttonClass("ghost")}>
        Delete my account
      </button>
    );
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        start(async () => {
          const r = await deleteAccount(confirm);
          if (r && !r.ok) setError(r.error);
        });
      }}
      className="space-y-3"
    >
      <p>This permanently deletes your account, protocol, logs, check-ins, measurements, chats and text history. It can&apos;t be undone. Download your data first if you want a copy.</p>
      <label htmlFor={id} className="font-medium">Type DELETE to confirm</label>
      <input id={id} value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="off" className="block min-h-tap w-full max-w-64 rounded-button border border-flare bg-paper px-4" />
      {error && <p role="alert" className="text-flare">{error}</p>}
      <div className="flex gap-3">
        <button type="submit" disabled={pending} className={buttonClass("secondary")}>
          {pending ? "Deleting…" : "Delete permanently"}
        </button>
        <button type="button" onClick={() => setOpen(false)} className={buttonClass("ghost")}>Cancel</button>
      </div>
    </form>
  );
}
