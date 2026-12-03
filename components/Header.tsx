import Link from "next/link";
import { HeaderShell } from "@/components/HeaderShell";
import { Logo } from "@/components/Logo";
import { MobileNav } from "@/components/MobileNav";
import { nav } from "@/lib/copy/site";

export function Header() {
  return (
    <HeaderShell>
      <div className="shell flex h-16 items-center justify-between">
        <Link href="/" aria-label="novari home" className="rounded-button">
          <Logo variant="inherit" size={28} />
        </Link>
        <nav aria-label="Main" className="hidden md:block">
          <ul className="flex items-center gap-1">
            {nav.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="inline-flex min-h-tap items-center rounded-full px-4 font-medium hover:bg-current/10">
                  {item.label}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/app" className="ml-2 inline-flex min-h-tap items-center rounded-full border border-current px-5 font-semibold hover:bg-current/10">
                Sign in
              </Link>
            </li>
          </ul>
        </nav>
        <MobileNav items={nav} />
      </div>
    </HeaderShell>
  );
}
