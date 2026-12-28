"use server";

import type { User } from "@supabase/supabase-js";
import { hasConsent } from "@/lib/auth-rules";
import type { SaveAnswer } from "@/lib/held-sessions";
import { scopeFor } from "@/lib/local-items";
import {
  applyCorrections,
  cleanCorrections,
  cleanSession,
  fromRow,
  isUuid,
  toRow,
  wordColumns,
  type PracticeSession,
  type SessionRow,
} from "@/lib/sessions";
import { ACCOUNTS_NOT_READY } from "@/lib/supabase/config";
import { createSupabaseClient } from "@/lib/supabase/server";

const LOG_IN = "You are no longer logged in. Log in again to save this session.";
const TRY_AGAIN = "This could not be saved to your account. Try again in a moment.";

async function signedIn() {
  const supabase = await createSupabaseClient();
  if (!supabase) return { problem: ACCOUNTS_NOT_READY };
  const { data } = await supabase.auth.getUser();
  const user: User | null = data.user;
  if (!user || !hasConsent(user.user_metadata)) return { problem: LOG_IN };
  return { supabase, user };
}

/** Saves a finished session once. Sending the same one again changes nothing. */
export async function saveSession(input: PracticeSession, scope: string): Promise<SaveAnswer> {
  const session = cleanSession(input);
  if (!session) return { saved: false, message: "This session could not be read, so it was not saved." };

  const { supabase, user, problem } = await signedIn();
  if (!supabase) return { saved: false, message: problem };
  // A session held for one account must never be saved to another.
  if (scope !== scopeFor(user.id)) return { saved: false, message: LOG_IN };

  const { error } = await supabase
    .from("practice_sessions")
    .upsert(
      { ...toRow(session), ...wordColumns(session), user_id: user.id },
      { onConflict: "id", ignoreDuplicates: true },
    );
  return error ? { saved: false, message: TRY_AGAIN } : { saved: true };
}

export type CorrectionAnswer =
  | { saved: true; session: PracticeSession }
  | { saved: false; message: string };

/** Saves corrected words and measures them again. Sound measures stay as they were. */
export async function correctTranscript(id: string, input: unknown): Promise<CorrectionAnswer> {
  const corrections = cleanCorrections(input);
  if (!corrections || !isUuid(id)) return { saved: false, message: TRY_AGAIN };

  const { supabase, problem } = await signedIn();
  if (!supabase) return { saved: false, message: problem };

  const { data } = await supabase
    .from("practice_sessions")
    .select()
    .eq("id", id)
    .maybeSingle<SessionRow>();
  if (!data) return { saved: false, message: TRY_AGAIN };

  const before = fromRow(data);
  const session = {
    ...before,
    transcript: applyCorrections(before.transcript, corrections),
    correctedAt: new Date().toISOString(),
    // The old coaching was about the old words. The report asks for it again.
    coaching: null,
  };
  const { data: changed, error } = await supabase
    .from("practice_sessions")
    .update({
      transcript: session.transcript,
      corrected_at: session.correctedAt,
      coaching: null,
      ...wordColumns(session),
    })
    .eq("id", id)
    .select("id");
  return error || changed.length === 0
    ? { saved: false, message: TRY_AGAIN }
    : { saved: true, session };
}
