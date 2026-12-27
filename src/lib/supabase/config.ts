export type SupabaseConfig =
  | { ready: true; url: string; publishableKey: string }
  | { ready: false; problem: string };

type PublicEnv = { url: string | undefined; publishableKey: string | undefined };

/**
 * Checks the two public settings without throwing, so every screen stays
 * browsable before the project's keys exist.
 */
export function readSupabaseConfig(env: PublicEnv): SupabaseConfig {
  const url = env.url?.trim();
  const publishableKey = env.publishableKey?.trim();

  const missing = [
    !url && "NEXT_PUBLIC_SUPABASE_URL",
    !publishableKey && "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
  ].filter(Boolean);

  if (!url || !publishableKey) {
    return { ready: false, problem: `Missing ${missing.join(" and ")}.` };
  }
  if (!isHttpUrl(url)) {
    return { ready: false, problem: "NEXT_PUBLIC_SUPABASE_URL is not a valid address." };
  }
  if (isServerKey(publishableKey)) {
    return {
      ready: false,
      problem:
        "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY holds a server-only key. Use the publishable key.",
    };
  }
  return { ready: true, url, publishableKey };
}

export function supabaseConfig(): SupabaseConfig {
  // Next.js only inlines these when each name is written out in full.
  return readSupabaseConfig({
    url: process.env.NEXT_PUBLIC_SUPABASE_URL,
    publishableKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  });
}

export const ACCOUNTS_NOT_READY =
  "Accounts are not connected yet. The Supabase keys for this project have not been added, so nothing was sent or saved.";

function isHttpUrl(value: string): boolean {
  try {
    return ["http:", "https:"].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}

/** Catches a secret key, or an older service_role token, in the public slot. */
function isServerKey(key: string): boolean {
  if (key.startsWith("sb_secret_")) return true;
  const payload = key.split(".")[1];
  if (!payload) return false;
  try {
    const json = atob(payload.replace(/-/g, "+").replace(/_/g, "/"));
    return (JSON.parse(json) as { role?: unknown }).role === "service_role";
  } catch {
    return false;
  }
}
