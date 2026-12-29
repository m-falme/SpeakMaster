import { createClient } from "@supabase/supabase-js";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { cleanCoaching } from "@/lib/coaching";
import { ruleCoaching } from "@/lib/rule-coaching";
import { newSession, toRow } from "@/lib/sessions";
import { POST as reply } from "./interview/reply/route";
import { POST as coach } from "./sessions/[id]/coaching/route";

/** The real routes, with only the network and the login replaced. */
let signedIn: boolean;
let rows: object[];
let updates: { url: URL; body: Record<string, unknown> }[];
let modelCalls: string[];
let modelSays: string | null;

vi.mock("server-only", () => ({}));
vi.mock("@/lib/viewer", () => ({ getViewer: async () => (signedIn ? { id: "u" } : null) }));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseClient: async () =>
    createClient("http://supabase.test", "sb_publishable_test", {
      auth: { persistSession: false },
      global: {
        fetch: async (input: RequestInfo | URL, init?: RequestInit) => {
          if (init?.method !== "PATCH") return Response.json(rows);
          updates.push({ url: new URL(String(input)), body: JSON.parse(String(init.body)) });
          return new Response(null, { status: 204 });
        },
      },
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
    startedAt: "2026-12-28T09:00:00.000Z",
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
    transcript: [{ atMs: 2000, who: "you", text: "I care for patients every day." }],
    recognized: true,
  },
  { selfRating: 60, reflection: null },
);
const AI = {
  summary: "Your answers were short. Add one example.",
  strengths: [{ title: "Clear start", text: "You said “I care for patients”." }],
  fixes: [{ title: "Add an example", text: "Describe one patient and the result." }],
};

beforeEach(() => {
  signedIn = true;
  rows = [toRow(session)];
  updates = [];
  modelCalls = [];
  modelSays = JSON.stringify(AI);
  vi.stubEnv("OPENROUTER_API_KEY", "test-key");
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.stubGlobal("fetch", async (_: string, init: RequestInit) => {
    modelCalls.push(String(init.body));
    return modelSays === null
      ? new Response(null, { status: 503 })
      : Response.json({ choices: [{ message: { content: modelSays } }] });
  });
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const askCoach = (id: string = session.id) =>
  coach(new Request("http://app.test", { method: "POST" }), { params: Promise.resolve({ id }) });

describe("coaching for a session", () => {
  test("is written by a model and kept with the session", async () => {
    const coaching = await (await askCoach()).json();
    expect(coaching).toEqual({ source: "ai", ...AI });
    expect(updates).toHaveLength(1);
    expect(updates[0].body).toEqual({ coaching });
    // A correction made in the meantime must not get coaching about the old words.
    expect(updates[0].url.searchParams.get("corrected_at")).toBe("is.null");
  });

  test("is not written again when a model already wrote it", async () => {
    const coaching = { source: "ai", ...AI, summary: "Written earlier." };
    rows = [{ ...toRow(session), coaching }];
    expect(await (await askCoach()).json()).toEqual(coaching);
    expect(modelCalls).toEqual([]);
    expect(updates).toEqual([]);
  });

  test("from the rules is replaced once a model can write it", async () => {
    rows = [{ ...toRow(session), coaching: ruleCoaching(session) }];
    const coaching = await (await askCoach()).json();
    expect(coaching).toEqual({ source: "ai", ...AI });
    expect(modelCalls).toHaveLength(1);
    expect(updates.map(({ body }) => body)).toEqual([{ coaching }]);
  });

  test("from the rules stays as saved without a key", async () => {
    vi.stubEnv("OPENROUTER_API_KEY", "");
    const coaching = { ...ruleCoaching(session), summary: "Saved earlier." };
    rows = [{ ...toRow(session), coaching }];
    expect(await (await askCoach()).json()).toEqual(coaching);
    expect(modelCalls).toEqual([]);
    expect(updates).toEqual([]);
  });

  test.each([
    ["every model fails", null],
    ["no answer can be used", "Well done!"],
  ])("from the rules stays as saved when %s", async (_, answer) => {
    modelSays = answer;
    const coaching = { ...ruleCoaching(session), summary: "Saved earlier." };
    rows = [{ ...toRow(session), coaching }];
    expect(await (await askCoach()).json()).toEqual(coaching);
    expect(modelCalls).toHaveLength(2);
    expect(updates).toEqual([]);
  });

  test("comes from the rules without a key, or when every model fails", async () => {
    modelSays = null;
    expect(await (await askCoach()).json()).toMatchObject({ source: "rules" });
    expect(modelCalls).toHaveLength(2);

    vi.stubEnv("OPENROUTER_API_KEY", "");
    modelCalls = [];
    const coaching = await (await askCoach()).json();
    expect(cleanCoaching(coaching)).toMatchObject({ source: "rules" });
    expect(modelCalls).toEqual([]);
    expect(updates.at(-1)!.body).toEqual({ coaching });
  });

  test("is refused for guests and for sessions that are not the user's", async () => {
    rows = [];
    expect((await askCoach()).status).toBe(404);
    signedIn = false;
    rows = [toRow(session)];
    expect((await askCoach()).status).toBe(404);
    expect(modelCalls).toEqual([]);
  });
});

describe("the interviewer's next line", () => {
  const body = {
    kind: "follow-up",
    interviewerId: "amina-hassan",
    field: "Nursing",
    difficulty: "Easy",
    question: "Tell me about yourself.",
    answer: "I care for patients.",
    earlier: [],
    cv: null,
    jobDescription: null,
  };
  const ask = (sent: unknown) =>
    reply(new Request("http://app.test", { method: "POST", body: JSON.stringify(sent) }));

  test("is one question about the answer", async () => {
    modelSays = "Which patients do you care for?";
    expect(await (await ask(body)).json()).toEqual({ status: "line", text: modelSays });
    expect(modelCalls[0]).toContain("I care for patients.");
  });

  test("is unavailable without a key", async () => {
    vi.stubEnv("OPENROUTER_API_KEY", "");
    expect(await (await ask(body)).json()).toEqual({ status: "unavailable" });
  });

  test("guests and broken requests never reach a model", async () => {
    expect((await ask({ ...body, kind: "anything" })).status).toBe(400);
    signedIn = false;
    expect((await ask(body)).status).toBe(401);
    expect(modelCalls).toEqual([]);
  });
});
