import { createClient } from "@supabase/supabase-js";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { newSession, toRow, type SessionRow } from "@/lib/sessions";
import { correctTranscript, saveSession } from "./session-actions";

/** The real actions and Supabase client, with only the network replaced. */
type Call = { method: string; url: URL; prefer: string; body: Record<string, unknown> };

const USER_ID = "00000000-0000-4000-8000-000000000001";
const SCOPE = `user:${USER_ID}`;

let user: { id: string; user_metadata: object } | null;
let rows: SessionRow[];
let broken: boolean;
let calls: Call[];

vi.mock("@/lib/supabase/server", () => ({
  createSupabaseClient: async () => {
    const client = createClient("http://supabase.test", "sb_publishable_test", {
      global: { fetch: answer },
      auth: { persistSession: false },
    });
    vi.spyOn(client.auth, "getUser").mockImplementation(
      async () => ({ data: { user }, error: null }) as never,
    );
    return client;
  },
}));

async function answer(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const headers = new Headers(init?.headers);
  calls.push({
    method: init?.method ?? "GET",
    url: new URL(String(input)),
    prefer: headers.get("prefer") ?? "",
    body: init?.body ? JSON.parse(String(init.body)) : {},
  });
  if (broken) return Response.json({ message: "no" }, { status: 500 });
  return Response.json(init?.method === "POST" ? null : rows);
}

const session = newSession(
  {
    retryOf: null,
    field: "Nursing",
    interviewerId: "amina-hassan",
    difficulty: "Easy",
    limitMinutes: 10,
  },
  {
    startedAt: "2026-12-27T09:00:00.000Z",
    durationMs: 90_000,
    overrunMs: 0,
    audio: {
      speakingMs: 30_000,
      pauseCount: 1,
      pauseTotalMs: 700,
      longestPauseMs: 700,
      volumeLevel: 50,
      volumeRangeDb: 8,
      pitchHz: 180,
      pitchRangeSemitones: 4,
    },
    transcript: [
      { atMs: 0, who: "interviewer", text: "Tell me about yourself." },
      { atMs: 2000, who: "you", text: "Um, I care for patience." },
    ],
    recognized: true,
  },
  { selfRating: 60, reflection: null },
);

beforeEach(() => {
  user = { id: USER_ID, user_metadata: { consent_recorded_at: "2026-12-27T00:00:00.000Z" } };
  rows = [toRow(session)];
  broken = false;
  calls = [];
});

describe("saving a session", () => {
  test("measures the words on the server and saves for the signed-in user", async () => {
    expect(await saveSession(session, SCOPE)).toEqual({ saved: true });
    expect(calls).toHaveLength(1);
    expect(calls[0]).toMatchObject({
      method: "POST",
      body: {
        id: session.id,
        user_id: USER_ID,
        word_count: 5,
        words_per_minute: 10,
        filler_count: 1,
        pause_count: 1,
      },
    });
    expect(calls[0].prefer).toContain("resolution=ignore-duplicates");
  });

  test.each([
    ["signed out", () => (user = null), SCOPE],
    ["without consent", () => (user = { id: USER_ID, user_metadata: {} }), SCOPE],
    ["held for another account", () => {}, "user:someone-else"],
  ])("nothing is sent when %s", async (_, arrange, scope) => {
    arrange();
    expect(await saveSession(session, scope)).toMatchObject({ saved: false });
    expect(calls).toEqual([]);
  });

  test("a changed or broken session is refused before Supabase", async () => {
    expect(await saveSession({ ...session, selfRating: 900 }, SCOPE)).toMatchObject({ saved: false });
    expect(calls).toEqual([]);
  });

  test("a database problem is reported, not hidden", async () => {
    broken = true;
    expect(await saveSession(session, SCOPE)).toMatchObject({ saved: false });
  });
});

describe("correcting the transcript", () => {
  test("sends only the transcript and word columns", async () => {
    const result = await correctTranscript(session.id, { 1: "I care for patients." });
    expect(result).toMatchObject({ saved: true });
    const [, update] = calls;
    expect(update.method).toBe("PATCH");
    expect(Object.keys(update.body).sort()).toEqual([
      "coaching",
      "corrected_at",
      "filler_count",
      "fillers_per_minute",
      "transcript",
      "word_count",
      "words_per_minute",
    ]);
    expect(update.body).toMatchObject({ word_count: 4, words_per_minute: 8, filler_count: 0 });
    // The old coaching was about the old words.
    expect(update.body.coaching).toBeNull();
    if (result.saved) expect(result.session.audio).toEqual(session.audio);
  });

  test("a session that is not the user's own is not found", async () => {
    rows = [];
    expect(await correctTranscript(session.id, { 1: "Hello" })).toMatchObject({ saved: false });
    expect(calls.map(({ method }) => method)).toEqual(["GET"]);
  });

  test("nothing is read while signed out or with bad input", async () => {
    expect(await correctTranscript("not-an-id", { 1: "x" })).toMatchObject({ saved: false });
    expect(await correctTranscript(session.id, "x")).toMatchObject({ saved: false });
    user = null;
    expect(await correctTranscript(session.id, { 1: "x" })).toMatchObject({ saved: false });
    expect(calls).toEqual([]);
  });
});
