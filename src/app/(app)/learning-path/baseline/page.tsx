import type { Metadata } from "next";
import { LaterPage } from "@/components/later-page";

export const metadata: Metadata = { title: "5-Minute Baseline Assessment" };

export default function BaselinePage() {
  return <LaterPage feature="baseline" title="5-Minute Baseline Assessment" />;
}
