import type { Metadata } from "next";
import { PlaceholderPage } from "@/components/PlaceholderPage";

export const metadata: Metadata = { title: "Lab panels", description: "Lab panels for wellness monitoring, at a lab or at home." };

export default function LabsPage() {
  return <PlaceholderPage label="Labs" title="Lab panels, at a lab or at home." body="See what each panel measures and which ones a provider may ask for." phase={2} />;
}
