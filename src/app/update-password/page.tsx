import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "@/components/auth-card";
import { UpdatePasswordForm } from "@/components/auth-forms";
import { MIN_PASSWORD_LENGTH } from "@/lib/auth-rules";

export const metadata: Metadata = { title: "Set a New Password" };

export default function UpdatePasswordPage() {
  return (
    <AuthCard
      doorTitle="Let’s get you back to your rooms."
      title="Set a new password"
      lead={`Use at least ${MIN_PASSWORD_LENGTH} characters. Other browsers will be logged out.`}
    >
      <UpdatePasswordForm />
      <p className="auth-switch">
        Link expired?{" "}
        <Link className="text-link" href="/forgot-password">
          Ask for a new one
        </Link>
      </p>
    </AuthCard>
  );
}
