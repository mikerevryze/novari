import Link from "next/link";
import type { PublicCategory } from "@/lib/catalog/public";

export function CategoryTabs({ categories, active }: { categories: PublicCategory[]; active: string | null }) {
  const tabs = [{ slug: null, name: "All" }, ...categories];
  return (
    <nav aria-label="Categories" className="no-scrollbar -mx-4 overflow-x-auto px-4 md:-mx-8 md:px-8">
      <ul className="flex w-max gap-2 pb-2">
        {tabs.map((t) => {
          const current = t.slug === active;
          return (
            <li key={t.slug ?? "all"}>
              <Link
                href={t.slug ? `/shop/${t.slug}` : "/shop"}
                aria-current={current ? "page" : undefined}
                className={`inline-flex min-h-tap items-center whitespace-nowrap rounded-full border px-5 font-medium transition-colors ${
                  current ? "border-midnight bg-midnight text-paper" : "border-line bg-paper text-midnight hover:border-midnight"
                }`}
              >
                {t.name}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
