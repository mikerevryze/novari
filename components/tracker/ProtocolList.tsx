"use client";

import { useState, useTransition } from "react";
import { setProtocolStatus } from "@/app/app/actions";
import { buttonClass } from "@/components/Button";
import { ProtocolForm, type ProductOption, type ProtocolDraft } from "./ProtocolForm";

export type ProtocolView = ProtocolDraft & { id: string; name: string; status: "active" | "paused" | "ended"; scheduleLabel: string };

export function ProtocolList({ items, products, today }: { items: ProtocolView[]; products: ProductOption[]; today: string }) {
  const [adding, setAdding] = useState(items.length === 0);
  const [editing, setEditing] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const status = (id: string, s: ProtocolView["status"]) => start(async () => void (await setProtocolStatus(id, s)));
  const groups: [string, ProtocolView[]][] = [
    ["Taking now", items.filter((i) => i.status === "active")],
    ["Paused", items.filter((i) => i.status === "paused")],
    ["Ended", items.filter((i) => i.status === "ended")],
  ];

  return (
    <div className="space-y-8">
      {adding ? (
        <section aria-labelledby="add-heading" className="rounded-card bg-paper p-5">
          <div className="flex items-baseline justify-between">
            <h2 id="add-heading" className="text-xl">Add an item</h2>
            {items.length > 0 && (
              <button type="button" onClick={() => setAdding(false)} className="min-h-tap text-slate underline underline-offset-4">Cancel</button>
            )}
          </div>
          <div className="mt-4">
            <ProtocolForm products={products} today={today} onDone={() => setAdding(false)} />
          </div>
        </section>
      ) : (
        <button type="button" onClick={() => setAdding(true)} className={buttonClass("secondary", "w-full")}>Add an item</button>
      )}

      {groups.map(([title, list]) =>
        list.length ? (
          <section key={title} aria-label={title}>
            <h2 className="label text-slate">{title}</h2>
            <ul className="mt-2 space-y-3">
              {list.map((item) => (
                <li key={item.id} className="rounded-card bg-paper p-5">
                  {editing === item.id ? (
                    <>
                      <div className="flex items-baseline justify-between">
                        <h3 className="text-lg">Edit {item.name}</h3>
                        <button type="button" onClick={() => setEditing(null)} className="min-h-tap text-slate underline underline-offset-4">Cancel</button>
                      </div>
                      <div className="mt-4">
                        <ProtocolForm products={products} today={today} initial={item} onDone={() => setEditing(null)} />
                      </div>
                    </>
                  ) : (
                    <>
                      <h3 className="text-lg">{item.name}</h3>
                      <p className="mt-1">{item.doseLabel}</p>
                      <p className="mt-1 font-mono text-sm text-slate">{item.scheduleLabel}</p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <button type="button" onClick={() => setEditing(item.id)} className={buttonClass("ghost", "px-4")}>
                          Edit<span className="sr-only"> {item.name}</span>
                        </button>
                        {item.status === "active" && (
                          <button type="button" disabled={pending} onClick={() => status(item.id, "paused")} className={buttonClass("ghost", "px-4")}>
                            Pause<span className="sr-only"> {item.name}</span>
                          </button>
                        )}
                        {item.status !== "active" && (
                          <button type="button" disabled={pending} onClick={() => status(item.id, "active")} className={buttonClass("ghost", "px-4")}>
                            Resume<span className="sr-only"> {item.name}</span>
                          </button>
                        )}
                        {item.status !== "ended" && (
                          <button type="button" disabled={pending} onClick={() => status(item.id, "ended")} className={buttonClass("ghost", "px-4")}>
                            End<span className="sr-only"> {item.name}</span>
                          </button>
                        )}
                      </div>
                    </>
                  )}
                </li>
              ))}
            </ul>
          </section>
        ) : null,
      )}
    </div>
  );
}
