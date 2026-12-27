import type { Metadata } from "next";
import { LaterPage } from "@/components/later-page";

export const metadata: Metadata = { title: "Daily Drills" };

export default function DrillsPage() {
  return <LaterPage feature="drills" title="Daily Drills" />;
}
