"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export const APP_NAV = [
  { href: "/app", label: "Today" },
  { href: "/app/protocol", label: "Protocol" },
  { href: "/app/log", label: "Log" },
  { href: "/app/insights", label: "Insights" },
  { href: "/app/texts", label: "Texts" },
  { href: "/app/settings", label: "Settings" },
];

/** Tabs across the top on desktop, fixed to the bottom on phones. */
export function AppNav() {
  const path = usePathname();
  return (
    <nav aria-label="Tracker" className="print:hidden fixed inset-x-0 bottom-0 z-30 border-t border-line bg-paper md:static md:border-t-0 md:border-b md:bg-transparent">
      <ul className="mx-auto flex max-w-3xl">
        {APP_NAV.map((item) => {
          const active = item.href === "/app" ? path === "/app" : path.startsWith(item.href);
          return (
            <li key={item.href} className="flex-1">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-tap items-center justify-center px-1 text-sm font-medium md:text-base ${
                  active ? "border-t-2 border-midnight text-midnight md:border-t-0 md:border-b-2" : "text-slate"
                }`}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
