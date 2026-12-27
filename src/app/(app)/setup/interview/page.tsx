import type { Metadata } from "next";
import { InterviewSetup } from "@/components/setup/interview-setup";
import { scopeFor } from "@/lib/local-items";
import { getProfileField, getViewer } from "@/lib/viewer";

export const metadata: Metadata = { title: "Interview Setup" };

export default async function InterviewSetupPage() {
  const [viewer, profileField] = await Promise.all([getViewer(), getProfileField()]);
  return <InterviewSetup scope={scopeFor(viewer?.id)} profileField={profileField} />;
}
