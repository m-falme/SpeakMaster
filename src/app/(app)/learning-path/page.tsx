import type { Metadata } from "next";
import { LaterPage } from "@/components/later-page";

export const metadata: Metadata = { title: "Learning Path" };

export default function LearningPathPage() {
  return <LaterPage feature="learningPath" title="Learning Path" />;
}
