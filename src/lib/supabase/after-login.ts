import "server-only";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { hasConsent } from "@/lib/auth-rules";

/**
 * Where a login leads: the consent question if it was never answered, then
 * onboarding for someone who has not been through it, otherwise the Lobby.
 */
export async function pageAfterLogin(
  supabase: SupabaseClient,
  user: User,
  consented = hasConsent(user.user_metadata),
): Promise<"/consent" | "/onboarding" | "/lobby"> {
  if (!consented) return "/consent";

  const { data, error } = await supabase
    .from("profiles")
    .select("id")
    .eq("id", user.id)
    .maybeSingle();
  // If the lookup itself fails, the Lobby is the safe place to land.
  return !error && !data ? "/onboarding" : "/lobby";
}

/**
 * Saves the consent time once, then renews the login so its token says so. If
 * either step fails the person is signed out, and the answer is false.
 */
export async function recordConsent(supabase: SupabaseClient, user: User): Promise<boolean> {
  let { error } = hasConsent(user.user_metadata)
    ? { error: null }
    : await supabase.auth.updateUser({
        data: { consent_recorded_at: new Date().toISOString() },
      });
  if (!error) ({ error } = await supabase.auth.refreshSession());
  if (!error) return true;

  await supabase.auth.signOut({ scope: "local" });
  return false;
}
