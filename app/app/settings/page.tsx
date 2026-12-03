import type { Metadata } from "next";
import { Suspense } from "react";
import { DeleteAccount } from "@/components/tracker/DeleteAccount";
import { SettingsForm } from "@/components/tracker/SettingsForm";
import { buttonClass } from "@/components/Button";
import { requireMember } from "@/lib/tracker/session";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <>
      <h1 className="text-3xl">Settings.</h1>
      <Suspense fallback={<div className="h-96" aria-busy="true" />}>
        <Settings />
      </Suspense>
    </>
  );
}

function formatPhone(e164: string | null) {
  const d = e164?.replace(/^\+1/, "") ?? "";
  return d.length === 10 ? `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}` : d;
}

async function Settings() {
  const me = await requireMember("/app/settings");
  return (
    <div className="mt-6 space-y-12">
      <p className="text-slate">Signed in as <span className="font-medium text-midnight">{me.email}</span></p>
      <SettingsForm
        initial={{
          name: me.name ?? "",
          state: me.state ?? "",
          timezone: me.timezone,
          phone: formatPhone(me.phone),
          smsEnabled: me.smsEnabled,
          checkInTime: me.checkInTime,
        }}
      />
      <section aria-labelledby="data-heading" className="space-y-3">
        <h2 id="data-heading" className="text-xl">Your data</h2>
        <p className="text-slate">Download everything you&apos;ve logged as a spreadsheet (CSV).</p>
        {/* A plain link: the download is a file, not a page. */}
        <a href="/api/export" download className={buttonClass("ghost")}>Download my data</a>
      </section>
      <section aria-labelledby="delete-heading" className="space-y-3 border-t border-line pt-8">
        <h2 id="delete-heading" className="text-xl">Delete account</h2>
        <DeleteAccount />
      </section>
    </div>
  );
}
