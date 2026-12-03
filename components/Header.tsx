import Link from "next/link";
import { Logo } from "@/components/Logo";
import { MobileNav } from "@/components/MobileNav";
import { nav } from "@/lib/copy/site";

export function Header() {
  return (
    <header className="print:hidden sticky top-0 z-40 border-b border-line bg-paper/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Link href="/" aria-label="novari home" className="rounded-button">
          <Logo size={28} />
        </Link>
        <nav aria-label="Main" className="hidden md:block">
          <ul className="flex items-center gap-1">
            {nav.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="inline-flex min-h-tap items-center rounded-button px-4 font-medium text-midnight hover:bg-mist">
                  {item.label}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/app" className="ml-2 inline-flex min-h-tap items-center rounded-button border border-midnight px-4 font-semibold hover:bg-midnight/5">
                Sign in
              </Link>
            </li>
          </ul>
        </nav>
        <MobileNav items={nav} />
      </div>
    </header>
  );
}
