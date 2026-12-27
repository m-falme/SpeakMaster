import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthCard } from "@/components/auth-card";
import { ConsentForm } from "@/components/auth-forms";
import { hasConsent } from "@/lib/auth-rules";
import { getClaims } from "@/lib/viewer";

export const metadata: Metadata = { title: "Your Consent" };

/** For an account made through Google from Log In, which has no consent box. */
export default async function ConsentPage() {
  const claims = await getClaims();
  if (!claims) redirect("/login");
  if (hasConsent(claims.user_metadata)) redirect("/lobby");

  return (
    <AuthCard
      doorTitle="Your first door is one step away."
      title="Before you continue"
      lead="Your account needs your consent. If you do not agree, you will be logged out."
    >
      <ConsentForm />
    </AuthCard>
  );
}
