import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard, GoogleFailed } from "@/components/auth-card";
import { SignUpForm } from "@/components/auth-forms";

export const metadata: Metadata = { title: "Sign Up" };

export default async function SignUpPage({ searchParams }: PageProps<"/signup">) {
  const { google } = await searchParams;

  return (
    <AuthCard
      full
      doorTitle="Your first door is one step away."
      title="Create your account"
      lead="Free to start. Set up takes under a minute."
    >
      {google === "failed" && <GoogleFailed />}
      <SignUpForm />
      <p className="auth-switch">
        Already have an account?{" "}
        <Link className="text-link" href="/login">
          Log In
        </Link>
      </p>
    </AuthCard>
  );
}
