import type { Metadata } from "next";
import { AccountMenu } from "@/components/account-menu";
import { Brand } from "@/components/brand";
import { OnboardingForm } from "@/components/onboarding-form";
import { firstName } from "@/lib/auth-rules";
import { getViewer } from "@/lib/viewer";

export const metadata: Metadata = { title: "Set Up Your Practice" };

export default async function OnboardingPage() {
  const viewer = await getViewer();
  const name = firstName(viewer?.name);

  return (
    <>
      <header className="top-bar">
        <Brand href="/lobby" />
        <p className="onboarding-step">
          <span className="mono">Step 1 of 1</span> · Set up your profile
        </p>
        <AccountMenu account={viewer && { name: viewer.name, email: viewer.email }} />
      </header>
      <main className="onboarding">
        <h1 className="display">
          {name ? `Welcome, ${name}. Let’s set up your practice` : "Let’s set up your practice"}
        </h1>
        <p className="lead">
          Three quick choices. We use them to pick your default topics, daily drill words, and room
          contexts.
        </p>
        <OnboardingForm />
      </main>
    </>
  );
}
