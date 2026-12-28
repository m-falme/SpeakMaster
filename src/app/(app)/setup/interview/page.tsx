import type { Metadata } from "next";
import { InterviewSetup } from "@/components/setup/interview-setup";
import { hasLiveAi } from "@/lib/ai/openrouter";
import { scopeFor } from "@/lib/local-items";
import { getSession } from "@/lib/session-data";
import { retrySettings } from "@/lib/sessions";
import { getProfileField, getViewer } from "@/lib/viewer";

export const metadata: Metadata = { title: "Interview Setup" };

export default async function InterviewSetupPage({ searchParams }: PageProps<"/setup/interview">) {
  const { retry } = await searchParams;
  const [viewer, profileField, earlier] = await Promise.all([
    getViewer(),
    getProfileField(),
    getSession(retry),
  ]);
  return (
    <InterviewSetup
      scope={scopeFor(viewer?.id)}
      profileField={profileField}
      hasLiveAi={hasLiveAi()}
      retry={earlier && retrySettings(earlier)}
    />
  );
}
