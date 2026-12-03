import { ButtonLink } from "@/components/Button";

/** Temporary page body for routes built in a later phase. */
export function PlaceholderPage({ label, title, body, phase }: { label: string; title: string; body: string; phase: number }) {
  return (
    <section className="mx-auto max-w-3xl px-4 py-16">
      <p className="label text-slate">{label}</p>
      <h1 className="mt-2 text-3xl md:text-4xl">{title}</h1>
      <p className="mt-4 text-slate">{body}</p>
      <p className="mt-2 font-mono text-sm text-slate">[PLACEHOLDER] Built in phase {String(phase).padStart(2, "0")}.</p>
      <div className="mt-8">
        <ButtonLink href="/" variant="ghost">Back to home</ButtonLink>
      </div>
    </section>
  );
}
