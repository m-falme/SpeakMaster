import type { Metadata } from "next";
import { LaterPage } from "@/components/later-page";

export const metadata: Metadata = { title: "Progress" };

export default function ProgressPage() {
  return <LaterPage feature="progress" title="Progress" />;
}
