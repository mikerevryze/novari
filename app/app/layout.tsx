import type { Metadata } from "next";
import { AppNav } from "@/components/tracker/AppNav";

// Member area: never indexed, and no ad or analytics scripts are loaded anywhere in it.
export const metadata: Metadata = { title: { default: "Today", template: "%s · novari" }, robots: { index: false, follow: false } };

export default function AppLayout({ children }: LayoutProps<"/app">) {
  return (
    <div className="pb-20 md:pb-0">
      <AppNav />
      <div className="mx-auto max-w-3xl px-4 py-6">{children}</div>
    </div>
  );
}
