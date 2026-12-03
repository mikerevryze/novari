import type { Metadata } from "next";
import { Suspense } from "react";
import { SettingsForm } from "@/components/tracker/SettingsForm";
import { requireMember } from "@/lib/tracker/session";

export const metadata: Metadata = { title: "Welcome" };

export default function WelcomePage() {
  return (
    <>
      <p className="label text-slate">Step 1 of 2</p>
      <h1 className="mt-1 text-3xl">Welcome to novari.</h1>
      <p className="mt-2 text-slate">Two quick things so reminders land at the right time. Next, you&apos;ll add what you&apos;re taking.</p>
      <Suspense fallback={<div className="h-96" aria-busy="true" />}>
        <Welcome />
      </Suspense>
    </>
  );
}

async function Welcome() {
  const me = await requireMember("/app/welcome");
  return (
    <div className="mt-6">
      <SettingsForm
        welcome
        initial={{ name: me.name ?? "", state: me.state ?? "", timezone: me.timezone, phone: "", smsEnabled: true, checkInTime: me.checkInTime }}
      />
    </div>
  );
}
