import { createClient } from "@supabase/supabase-js";
import { beforeEach, expect, test, vi } from "vitest";
import { getLastSession } from "./session-data";
import { newSession, toRow, type SessionRow } from "./sessions";

/** The real reader and Supabase client, with only the network replaced. */
let signedIn: boolean;
let rows: SessionRow[];
let broken: boolean;
let calls: URL[];

vi.mock("server-only", () => ({}));
vi.mock("./viewer", () => ({ getViewer: async () => (signedIn ? { name: "Test" } : null) }));
vi.mock("./supabase/server", () => ({
  createSupabaseClient: async () =>
    createClient("http://supabase.test", "sb_publishable_test", {
      global: {
        fetch: async (input: RequestInfo | URL) => {
          calls.push(new URL(String(input)));
          return broken
            ? Response.json({ message: "no such table" }, { status: 404 })
            : Response.json(rows);
        },
      },
      auth: { persistSession: false },
    }),
}));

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
    transcript: [{ atMs: 2000, who: "you", text: "I care for patients." }],
    recognized: true,
  },
  { selfRating: 60, reflection: null },
);

beforeEach(() => {
  signedIn = true;
  rows = [toRow(session)];
  broken = false;
  calls = [];
});

test("the lobby gets the newest saved interview only", async () => {
  expect(await getLastSession()).toEqual(session);
  expect(calls).toHaveLength(1);
  expect(calls[0].pathname).toBe("/rest/v1/practice_sessions");
  expect(calls[0].searchParams.get("order")).toBe("started_at.desc");
  expect(calls[0].searchParams.get("limit")).toBe("1");
});

test("with nothing saved there is no session", async () => {
  rows = [];
  expect(await getLastSession()).toBeNull();
});

test("a guest has no session, and the database is not asked", async () => {
  signedIn = false;
  expect(await getLastSession()).toBeNull();
  expect(calls).toEqual([]);
});

test("a failure is reported, not shown as having no sessions", async () => {
  broken = true;
  expect(await getLastSession()).toBe("unavailable");
});
