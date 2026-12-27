import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "@/components/auth-card";
import { ForgotPasswordForm } from "@/components/auth-forms";

export const metadata: Metadata = { title: "Forgot Password" };

export default function ForgotPasswordPage() {
  return (
    <AuthCard
      doorTitle="Let’s get you back to your rooms."
      title="Forgot your password?"
      lead="Enter your email and we will send a link to set a new one."
    >
      <ForgotPasswordForm />
      <p className="auth-switch">
        Remembered it?{" "}
        <Link className="text-link" href="/login">
          Log In
        </Link>
      </p>
    </AuthCard>
  );
}
