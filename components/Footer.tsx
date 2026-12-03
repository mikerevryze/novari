import Link from "next/link";
import { Logo } from "@/components/Logo";
import { DISCLAIMERS } from "@/lib/compliance";
import { footerLinks, siteMeta, support } from "@/lib/copy/site";

export function Footer() {
  const contact = [
    support.email && <a key="e" href={`mailto:${support.email}`} className="underline-offset-4 hover:underline">{support.email}</a>,
    support.phone && <a key="p" href={`tel:${support.phone.replace(/[^\d+]/g, "")}`} className="underline-offset-4 hover:underline">{support.phone}</a>,
  ].filter(Boolean);
  return (
    <footer data-header="dark" className="print:hidden surface-dark bg-midnight text-paper">
      <div className="shell grid gap-10 py-14 md:grid-cols-12 md:py-20">
        <div className="md:col-span-6">
          <Logo variant="dark" size={40} />
          <p className="mt-6 max-w-md font-heading text-3xl leading-tight md:text-4xl">{siteMeta.tagline}</p>
          {contact.length > 0 && (
            <p className="mt-6 flex flex-wrap gap-x-2 text-paper/80">
              <span>Support:</span>
              {contact.flatMap((c, i) => (i ? [<span key={`s${i}`} aria-hidden="true">·</span>, c] : [c]))}
            </p>
          )}
        </div>
        <FooterList title="Explore" links={footerLinks.explore} />
        <FooterList title="Legal" links={footerLinks.legal} />
      </div>
      <div className="border-t border-paper/15">
        <div className="shell space-y-2 py-8 text-sm text-paper/75">
          <p>{DISCLAIMERS.general}</p>
          <p>{DISCLAIMERS.compounded}</p>
          <p className="font-mono">© <CopyrightYear /> novari</p>
        </div>
      </div>
    </footer>
  );
}

function FooterList({ title, links }: { title: string; links: { href: string; label: string }[] }) {
  return (
    <div className="md:col-span-3">
      <h2 className="label text-dawn">{title}</h2>
      <ul className="mt-4">
        {links.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="nudge-parent inline-flex min-h-tap items-center gap-2 text-lg hover:text-dawn">
              {l.label}
              <span aria-hidden="true" className="nudge text-paper/40">→</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

async function CopyrightYear() {
  "use cache";
  return new Date().getFullYear();
}
