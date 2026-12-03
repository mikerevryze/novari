import type { Metadata } from "next";

export const metadata: Metadata = { title: "Check your email" };

export default function CheckEmailPage() {
  return (
    <section className="mx-auto max-w-xl px-4 py-16">
      <p className="label text-slate">Sign in</p>
      <h1 className="mt-2 text-3xl">Check your email.</h1>
      <p className="mt-3 text-slate">We sent you a sign-in link. It works for 24 hours.</p>
    </section>
  );
}
