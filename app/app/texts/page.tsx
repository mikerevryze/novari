import { asc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { TextComposer } from "@/components/tracker/TextComposer";
import { db } from "@/lib/db";
import { smsMessages } from "@/lib/db/schema";
import { simulatorEnabled } from "@/lib/sms/simulate";
import { requireMember } from "@/lib/tracker/session";

export const metadata: Metadata = { title: "Texts" };

export default function TextsPage() {
  return (
    <>
      <h1 className="text-3xl">Texts.</h1>
      <p className="mt-2 text-slate">
        Reply <span className="font-mono">1</span> when you take a dose, <span className="font-mono">2</span> if you skip it, or five numbers from 1 to 5 to check in. Your log updates on its own.
      </p>
      <Suspense fallback={<div className="h-96" aria-busy="true" />}>
        <Conversation />
      </Suspense>
    </>
  );
}

async function Conversation() {
  const me = await requireMember("/app/texts");
  const messages = await db().select().from(smsMessages).where(eq(smsMessages.userId, me.id)).orderBy(asc(smsMessages.createdAt), asc(smsMessages.id)).limit(200);
  const simulator = simulatorEnabled(me.isDemo);
  const fmt = new Intl.DateTimeFormat("en-US", { timeZone: me.timezone, month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

  if (!me.phone) {
    return (
      <section className="mt-6 rounded-card bg-paper p-5">
        <h2 className="text-lg">Add your mobile number</h2>
        <p className="mt-1 text-slate">Turn on text reminders to log doses and check-ins by text.</p>
        <Link href="/app/settings#texts" className="mt-3 inline-flex min-h-tap items-center font-semibold underline underline-offset-4">Go to settings</Link>
      </section>
    );
  }

  return (
    <div className="mt-6 space-y-4">
      {simulator && (
        <p className="rounded-card border border-line p-4 text-sm text-slate">
          <span className="font-semibold text-midnight">Preview mode.</span> Texts aren&apos;t sent to a real phone yet. Use the box below to reply as if you were texting from your phone.
        </p>
      )}
      <section aria-label="Conversation" className="rounded-card bg-paper p-4">
        {messages.length === 0 ? (
          <p className="py-8 text-center text-slate">No texts yet.{simulator ? " Tap “Text me a dose reminder” to try it." : ""}</p>
        ) : (
          <ol className="space-y-3">
            {messages.map((m) => (
              <li key={m.id} className={`flex flex-col ${m.direction === "in" ? "items-end" : "items-start"}`}>
                <p className="sr-only">{m.direction === "in" ? "You" : "novari"}:</p>
                <p className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2 ${m.direction === "in" ? "rounded-br-sm bg-midnight text-paper" : "rounded-bl-sm bg-mist text-midnight"}`}>
                  {m.body}
                </p>
                <p className="mt-1 font-mono text-xs text-slate">{fmt.format(m.createdAt)}</p>
              </li>
            ))}
          </ol>
        )}
      </section>
      {simulator ? (
        <TextComposer />
      ) : (
        <p className="text-sm text-slate">Reply from your phone. New messages show up here.</p>
      )}
    </div>
  );
}
