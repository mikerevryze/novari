import Link from "next/link";
import { Logo } from "@/components/Logo";
import { DISCLAIMERS } from "@/lib/compliance";
import { footerLinks, siteMeta, support } from "@/lib/copy/site";

export function Footer() {
  return (
    <footer className="print:hidden surface-dark bg-midnight text-paper">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 md:grid-cols-4">
        <div className="md:col-span-2">
          <Logo variant="dark" size={32} />
          <p className="mt-4 max-w-sm text-paper/80">{siteMeta.tagline}</p>
          <p className="mt-6 text-sm text-paper/80">
            Support: {support.email} · {support.phone}
          </p>
        </div>
        <FooterList title="Explore" links={footerLinks.explore} />
        <FooterList title="Legal" links={footerLinks.legal} />
      </div>
      <div className="border-t border-paper/15">
        <div className="mx-auto max-w-6xl space-y-2 px-4 py-6 text-sm text-paper/75">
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
    <div>
      <h2 className="label text-paper/70">{title}</h2>
      <ul className="mt-3">
        {links.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="inline-flex min-h-tap items-center rounded-button hover:underline">
              {l.label}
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
