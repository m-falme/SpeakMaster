import { localStore } from "./local-store";
import type { PracticeSession } from "./sessions";

/**
 * Finished sessions waiting to reach the account. They hold measurements and
 * the transcript, never sound, and are removed once Supabase has them.
 */
type HeldSession = { key: string; scope: string; session: PracticeSession };

export type SaveAnswer = { saved: true } | { saved: false; message: string };
type Save = (session: PracticeSession, scope: string) => Promise<SaveAnswer>;

export const CONNECTION_PROBLEM = "SpeakMaster could not be reached. Check your connection.";
const SAVED_EVENT = "speakmaster:session-saved";

const run = localStore("speakmaster-held", "sessions");

export async function holdSession(scope: string, session: PracticeSession): Promise<void> {
  await run("readwrite", (store) => store.put({ key: session.id, scope, session }));
}

async function heldSessions(scope: string): Promise<PracticeSession[]> {
  const held: HeldSession[] = await run("readonly", (store) => store.index("scope").getAll(scope));
  // Oldest first, so an attempt is saved before the retry that points to it.
  return held
    .map(({ session }) => session)
    .sort((a, b) => a.startedAt.localeCompare(b.startedAt));
}

/** Holds the session first, then saves it, so a lost connection loses nothing. */
export async function saveOrHold(
  scope: string,
  session: PracticeSession,
  save: Save,
): Promise<SaveAnswer & { held: boolean }> {
  const held = await holdSession(scope, session).then(
    () => true,
    () => false,
  );
  // The attempt being repeated has to be saved before the retry that names it.
  if (held && session.retryOf) await sendHeld(scope, save);
  const answer = await attempt(session, scope, save);
  if (answer.saved && held) await release(session);
  return { ...answer, held: held && !answer.saved };
}

let sending: Promise<number> | null = null;

/** Sends whatever this account has waiting, and says how many were saved. */
export function sendHeld(scope: string, save: Save): Promise<number> {
  sending ??= (async () => {
    let count = 0;
    for (const session of await heldSessions(scope)) {
      const answer = await attempt(session, scope, save);
      if (!answer.saved) continue;
      await release(session);
      window.dispatchEvent(new CustomEvent(SAVED_EVENT, { detail: session.id }));
      count += 1;
    }
    return count;
  })().finally(() => {
    sending = null;
  });
  return sending;
}

/** Calls back when a held session with this id reaches the account. */
export function onSessionSaved(id: string, listener: () => void): () => void {
  const check = (event: Event) => {
    if ((event as CustomEvent<string>).detail === id) listener();
  };
  window.addEventListener(SAVED_EVENT, check);
  return () => window.removeEventListener(SAVED_EVENT, check);
}

async function attempt(session: PracticeSession, scope: string, save: Save): Promise<SaveAnswer> {
  try {
    return await save(session, scope);
  } catch {
    return { saved: false, message: CONNECTION_PROBLEM };
  }
}

/** A copy left behind is harmless: saving the same session twice changes nothing. */
async function release(session: PracticeSession): Promise<void> {
  await run("readwrite", (store) => store.delete(session.id)).catch(() => {});
}
