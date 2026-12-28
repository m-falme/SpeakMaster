import { describe, expect, test } from "vitest";
import {
  applyCorrections,
  cleanCorrections,
  cleanSession,
  clockTime,
  fromRow,
  newSession,
  retrySettings,
  shortTime,
  toRow,
  wordColumns,
  wordMeasuresOf,
  type PracticeSession,
} from "./sessions";

const session: PracticeSession = newSession(
  {
    retryOf: null,
    field: "Software Engineering → Backend Engineering",
    interviewerId: "wanjiku-mwangi",
    difficulty: "Medium",
    limitMinutes: 15,
  },
  {
    startedAt: "2026-12-27T09:00:00.000Z",
    durationMs: 318_000,
    overrunMs: 0,
    audio: {
      speakingMs: 60_000,
      pauseCount: 9,
      pauseTotalMs: 9900,
      longestPauseMs: 2000,
      volumeLevel: 61,
      volumeRangeDb: 12.5,
      pitchHz: 142,
      pitchRangeSemitones: 5.1,
    },
    transcript: [
      { atMs: 0, who: "interviewer", text: "Tell me about yourself." },
      { atMs: 4000, who: "you", text: "Um, a late garage callback is matched once." },
    ],
    recognized: true,
  },
  { selfRating: 68, reflection: "Felt fine." },
);

describe("checking a session from the browser", () => {
  test("a real session passes unchanged, also with nothing measurable", () => {
    expect(cleanSession(structuredClone(session))).toEqual(session);
    const quiet = {
      ...session,
      transcript: [],
      audio: { ...session.audio, volumeLevel: null, pitchHz: null },
    };
    expect(cleanSession(quiet)).toEqual(quiet);
  });

  test("unknown extras, such as a user id, are dropped", () => {
    const cleaned = cleanSession({ ...session, user_id: "someone", audioFile: "x" });
    expect(Object.keys(cleaned!).sort()).toEqual(Object.keys(session).sort());
  });

  test.each([
    ["a bad id", { id: "1; drop table" }],
    ["an unknown interviewer", { interviewerId: "nobody" }],
    ["an unknown difficulty", { difficulty: "Extreme" }],
    ["a rating above 100", { selfRating: 101 }],
    ["a time limit above 30", { limitMinutes: 31 }],
    ["a negative duration", { durationMs: -1 }],
    ["an empty field", { field: "  " }],
    ["a long field", { field: "a".repeat(161) }],
    ["a long reflection", { reflection: "a".repeat(201) }],
    ["a bad date", { startedAt: "yesterday" }],
    ["an unknown speaker", { transcript: [{ atMs: 0, who: "audience", text: "Boo" }] }],
    ["a huge transcript", { transcript: Array(25).fill({ atMs: 0, who: "you", text: "a".repeat(4500) }) }],
    ["missing audio", { audio: undefined }],
    ["a made-up level", { audio: { ...session.audio, volumeLevel: Number.NaN } }],
  ])("%s is refused", (_, change) => {
    expect(cleanSession({ ...session, ...change })).toBeNull();
  });
});

describe("correcting the transcript", () => {
  test("changes only the user's own lines", () => {
    const corrected = applyCorrections(session.transcript, { 0: "Hacked", 1: " Daraja callback " });
    expect(corrected.map(({ text }) => text)).toEqual([
      "Tell me about yourself.",
      "Daraja callback",
    ]);
    expect(applyCorrections(session.transcript, { 7: "Nowhere" })).toEqual(session.transcript);
  });

  test("clearing a line removes it", () => {
    expect(applyCorrections(session.transcript, { 1: "  " })).toHaveLength(1);
  });

  test("word measures change and sound measures do not", () => {
    const corrected = {
      ...session,
      transcript: applyCorrections(session.transcript, { 1: "A late Daraja callback." }),
    };
    expect(wordMeasuresOf(session)).toMatchObject({ wordsPerMinute: 8, fillerCount: 1 });
    expect(wordMeasuresOf(corrected)).toMatchObject({ wordsPerMinute: 4, fillerCount: 0 });
    expect(corrected.audio).toEqual(session.audio);
  });

  test("bad corrections are refused", () => {
    for (const bad of [null, [], {}, "text", { a: "x" }, { 1: 5 }, { 1: "a".repeat(5001) }]) {
      expect(cleanCorrections(bad)).toBeNull();
    }
    expect(cleanCorrections({ 1: "" })).toEqual({ 1: "" });
  });
});

test("written answers are kept and marked, but do not count as speech", () => {
  const typed = { atMs: 9000, who: "you" as const, text: "Um, only written", typed: true as const };
  const mixed = { ...session, transcript: [...session.transcript, typed] };
  expect(cleanSession(structuredClone(mixed))).toEqual(mixed);
  expect(wordMeasuresOf(mixed)).toEqual(wordMeasuresOf(session));
});

test("coaching sent by the browser is ignored", () => {
  const coaching = { source: "ai", summary: "Perfect.", strengths: [], fixes: [] };
  expect(cleanSession({ ...session, coaching })?.coaching).toBeNull();
  expect(fromRow({ ...toRow(session), coaching }).coaching).toEqual(coaching);
  expect(fromRow({ ...toRow(session), coaching: { summary: 5 } }).coaching).toBeNull();
});

test("word measures wait until every missing line is filled in", () => {
  const gap = { ...session, transcript: [...session.transcript, { atMs: 9, who: "you", text: "" }] };
  expect(wordMeasuresOf(gap as PracticeSession)).toBeNull();
  expect(wordColumns(gap as PracticeSession)).toEqual({
    word_count: null,
    words_per_minute: null,
    filler_count: null,
    fillers_per_minute: null,
  });
});

test("a session survives the trip to a database row and back", () => {
  expect(fromRow(toRow(session))).toEqual(session);
});

test("a retry repeats the settings and names the earlier attempt", () => {
  expect(retrySettings(session)).toEqual({
    retryOf: session.id,
    field: session.field,
    interviewerId: "wanjiku-mwangi",
    difficulty: "Medium",
    limitMinutes: 15,
  });
});

test("times are easy to read", () => {
  expect(shortTime(318_000)).toBe("5m 18s");
  expect(shortTime(59_700)).toBe("1m 0s");
  expect(clockTime(166_900)).toBe("2:46");
  expect(clockTime(4000)).toBe("0:04");
});
