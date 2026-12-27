import "server-only";
import { cache } from "react";
import { hasConsent } from "./auth-rules";
import { createSupabaseClient } from "./supabase/server";

export type Viewer = { id: string; name: string | null; email: string | null };

/** What the login says about its owner. Verified, never just decoded. */
export const getClaims = cache(async () => {
  const supabase = await createSupabaseClient();
  if (!supabase) return null;
  try {
    const { data } = await supabase.auth.getClaims();
    return data?.claims ?? null;
  } catch {
    return null;
  }
});

/** The signed-in person, or null for a guest or someone who has not agreed yet. */
export const getViewer = cache(async (): Promise<Viewer | null> => {
  const claims = await getClaims();
  if (!claims || !hasConsent(claims.user_metadata)) return null;
  const name: unknown = claims.user_metadata?.full_name;
  return {
    id: claims.sub,
    name: typeof name === "string" && name.trim() ? name.trim() : null,
    email: claims.email ?? null,
  };
});

/** The field chosen at onboarding, used as the starting topic in setups. */
export const getProfileField = cache(async (): Promise<string | null> => {
  const viewer = await getViewer();
  const supabase = viewer && (await createSupabaseClient());
  if (!viewer || !supabase) return null;
  const { data } = await supabase
    .from("profiles")
    .select("field")
    .eq("id", viewer.id)
    .maybeSingle<{ field: string | null }>();
  return data?.field ?? null;
});
