import type { Metadata } from "next";
import { PlaceholderPage } from "@/components/PlaceholderPage";

export const metadata: Metadata = { title: "Shop", description: "Browse options for recovery, sleep, energy, longevity, weight, and hormones." };

export default function ShopPage() {
  return <PlaceholderPage label="Shop" title="The catalog, filtered by your state." body="Pick your state and see what a provider can prescribe where you live." phase={2} />;
}
