"use client";

import Link from "next/link";
import { useId, useState } from "react";

export function MobileNav({ items }: { items: { href: string; label: string }[] }) {
  const [open, setOpen] = useState(false);
  const menuId = useId();

  return (
    <div className="md:hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((o) => !o)}
        className="inline-flex min-h-tap min-w-tap items-center justify-center rounded-button px-3 font-medium"
      >
        <span className="label">{open ? "Close" : "Menu"}</span>
      </button>
      {open && (
        <nav id={menuId} aria-label="Mobile" className="absolute inset-x-0 top-16 border-b border-line bg-paper px-4 pb-4 text-midnight shadow-lg">
          <ul className="flex flex-col">
            {items.map((item) => (
              <li key={item.href}>
                <Link href={item.href} onClick={() => setOpen(false)} className="flex min-h-tap items-center border-b border-line text-lg font-medium">
                  {item.label}
                </Link>
              </li>
            ))}
            <li className="pt-4">
              <Link href="/app" onClick={() => setOpen(false)} className="flex min-h-tap items-center justify-center rounded-full border border-midnight font-semibold">
                Sign in
              </Link>
            </li>
          </ul>
        </nav>
      )}
    </div>
  );
}
