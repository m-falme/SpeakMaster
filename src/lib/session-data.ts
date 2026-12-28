import "server-only";
import { cache } from "react";
import type { Coaching } from "./coaching";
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

/**
 * Keeps the coaching with its session, unless the transcript was corrected
 * while it was being written. A failure only means it is written again later.
 */
export async function saveCoaching(session: PracticeSession, coaching: Coaching): Promise<void> {
  const supabase = await createSupabaseClient();
  if (!supabase) return;
  const own = supabase.from("practice_sessions").update({ coaching }).eq("id", session.id);
  const { error } = await (session.correctedAt === null
    ? own.is("corrected_at", null)
    : own.eq("corrected_at", session.correctedAt));
  if (error) console.warn("The coaching could not be saved.", error.code);
}

/**
 * The signed-in user's most recent saved interview, or null when there is none.
 * The lobby must still open when it cannot be loaded, so that is an answer too.
 */
export async function getLastSession(): Promise<PracticeSession | "unavailable" | null> {
  if (!(await getViewer())) return null;
  const supabase = await createSupabaseClient();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from("practice_sessions")
    .select()
    .order("started_at", { ascending: false })
    .limit(1)
    .maybeSingle<SessionRow>();
  if (error) return "unavailable";
  return data && fromRow(data);
}
