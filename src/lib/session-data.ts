import "server-only";
import { cache } from "react";
import { fromRow, isUuid, type PracticeSession, type SessionRow } from "./sessions";
import { createSupabaseClient } from "./supabase/server";
import { getViewer } from "./viewer";

/** One of the signed-in user's own sessions. Row level security hides the rest. */
export const getSession = cache(async (id: unknown): Promise<PracticeSession | null> => {
  if (!isUuid(id) || !(await getViewer())) return null;
  const supabase = await createSupabaseClient();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from("practice_sessions")
    .select()
    .eq("id", id)
    .maybeSingle<SessionRow>();
  if (error) throw new Error("The session could not be loaded.");
  return data && fromRow(data);
});
