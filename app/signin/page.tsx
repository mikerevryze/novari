import type { Metadata } from "next";
import { Suspense } from "react";
import { SignInForm } from "@/components/tracker/SignInForm";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default function SignInPage({ searchParams }: PageProps<"/signin">) {
  return (
    <section className="mx-auto max-w-md px-4 py-12">
      <p className="label text-slate">Members</p>
      <h1 className="mt-2 text-3xl">Sign in.</h1>
      <p className="mt-3 text-slate">No password. We email you a link that signs you in.</p>
      <div className="mt-8">
        <Suspense>
          <Form searchParams={searchParams} />
        </Suspense>
      </div>
    </section>
  );
}

async function Form({ searchParams }: { searchParams: PageProps<"/signin">["searchParams"] }) {
  const q = await searchParams;
  const next = typeof q.next === "string" && q.next.startsWith("/") && !q.next.startsWith("//") ? q.next : "/app";
  return <SignInForm next={next} />;
}
