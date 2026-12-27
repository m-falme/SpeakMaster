import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard, GoogleFailed, SentBack } from "@/components/auth-card";
import { LogInForm } from "@/components/auth-forms";

export const metadata: Metadata = { title: "Log In" };

export default async function LogInPage({ searchParams }: PageProps<"/login">) {
  const { link, google, consent } = await searchParams;

  return (
    <AuthCard
      doorTitle="Welcome back. Your rooms are ready."
      title="Log in to SpeakMaster"
      lead="Log in to get back to your practice rooms."
    >
      {link === "invalid" && (
        <SentBack>
          That email link did not work. It may have expired, or been opened in a different browser.
          Log in, or ask for a new link.
        </SentBack>
      )}
      {google === "failed" && <GoogleFailed />}
      {consent === "declined" && (
        <SentBack>
          You did not agree, so you have been logged out. You can log in again if you change your
          mind.
        </SentBack>
      )}
      {consent === "failed" && (
        <SentBack>
          Your consent could not be saved, so you are not logged in. Try again in a moment.
        </SentBack>
      )}
      <LogInForm />
      <p className="auth-switch">
        New to SpeakMaster?{" "}
        <Link className="text-link" href="/signup">
          Create an account
        </Link>
      </p>
    </AuthCard>
  );
}
