import { describe, expect, test } from "vitest";
import {
  combineParts,
  estimateParts,
  fillerScore,
  pauseScore,
  practiceEstimate,
  rateScore,
  timeScore,
} from "./practice-estimate";
import { applyCorrections, type PracticeSession } from "./sessions";

describe("the four parts, including the band edges", () => {
  test.each([
    [0, 0],
    [60, 0],
    [61, 100 / 65],
    [92.5, 50],
    [124, 6400 / 65],
    [125, 100],
    [140, 100],
    [155, 100],
    [156, 9400 / 95],
    [202.5, 50],
    [249, 100 / 95],
    [250, 0],
    [400, 0],
  ])("%d words a minute scores %d", (wordsPerMinute, score) => {
    expect(rateScore(wordsPerMinute)).toBeCloseTo(score, 8);
  });

  test.each([
    [0, 100],
    [1, 100],
    [1.1, 99],
    [6, 50],
    [10.9, 1],
    [11, 0],
    [30, 0],
  ])("%d fillers a minute scores %d", (fillersPerMinute, score) => {
    expect(fillerScore(fillersPerMinute)).toBeCloseTo(score, 8);
  });

  test.each([
    [100_000, 0, 100],
    [85_000, 15_000, 100],
    [84_000, 16_000, 3400 / 35],
    [67_500, 32_500, 50],
    [51_000, 49_000, 100 / 35],
    [50_000, 50_000, 0],
    [0, 5000, 0],
  ])("%d ms speaking with %d ms of pauses scores %d", (speakingMs, pauseTotalMs, score) => {
    expect(pauseScore(speakingMs, pauseTotalMs)).toBeCloseTo(score, 8);
  });

  test("with no answer time there is no pause score", () => {
    expect(pauseScore(0, 0)).toBeNull();
  });

  test.each([
    [0, 10, 100],
    [60_000, 10, 90],
    [300_000, 10, 50],
    [600_000, 10, 0],
    [900_000, 10, 0],
    [300_000, 5, 0],
  ])("%d ms over a %d minute limit scores %d", (overrunMs, limitMinutes, score) => {
    expect(timeScore(overrunMs, limitMinutes)).toBeCloseTo(score, 8);
  });
});

describe("combining the parts", () => {
  test("each part has its own weight", () => {
    const none = { rate: 0, fillers: 0, pauses: 0, time: 0 };
    expect(combineParts(none)).toBe(0);
    expect(combineParts({ ...none, rate: 100 })).toBe(30);
    expect(combineParts({ ...none, fillers: 100 })).toBe(30);
    expect(combineParts({ ...none, pauses: 100 })).toBe(20);
    expect(combineParts({ ...none, time: 100 })).toBe(20);
    expect(combineParts({ rate: 100, fillers: 100, pauses: 100, time: 100 })).toBe(100);
  });

  test("a half rounds up, and anything less rounds down", () => {
    const parts = { rate: 100, fillers: 100, pauses: 0, time: 0 };
    expect(combineParts({ ...parts, time: 52.5 })).toBe(71);
    expect(combineParts({ ...parts, time: 52.4 })).toBe(70);
    // 0.33 + 10.17 is exactly 10.5, whatever binary fractions make of it.
    expect(combineParts({ rate: 1.1, fillers: 33.9, pauses: 0, time: 0 })).toBe(11);
  });
});

/** One minute of speech with the given number of words and fillers. */
function session(words: number, fillers: number, change: Partial<PracticeSession> = {}) {
  const text = [...Array(fillers).fill("um"), ...Array(words - fillers).fill("service")].join(" ");
  return {
    limitMinutes: 10,
    overrunMs: 60_000,
    audio: {
      speakingMs: 60_000,
      pauseCount: 4,
      pauseTotalMs: 20_000,
      longestPauseMs: 9000,
      volumeLevel: 50,
      volumeRangeDb: 8,
      pitchHz: 180,
      pitchRangeSemitones: 4,
    },
    transcript: [
      { atMs: 0, who: "interviewer", text: "Tell me about yourself." },
      { atMs: 2000, who: "you", text },
    ],
    ...change,
  } satisfies Partial<PracticeSession>;
}

describe("the estimate for a session", () => {
  test("follows the formula", () => {
    // Rate 100, fillers 50, pauses 71.43 (a quarter of the time), time 90.
    expect(practiceEstimate(session(130, 6))).toBe(77);
  });

  test("the number of pauses does not matter, only their share", () => {
    const { audio } = session(130, 6);
    expect(practiceEstimate(session(130, 6, { audio: { ...audio, pauseCount: 40 } }))).toBe(77);
  });

  test("is not given without a usable transcript", () => {
    const { transcript } = session(130, 6);
    const question = transcript.slice(0, 1);
    const missing = { atMs: 9000, who: "you" as const, text: "" };
    expect(practiceEstimate(session(130, 6, { transcript: [] }))).toBeNull();
    expect(practiceEstimate(session(130, 6, { transcript: question }))).toBeNull();
    expect(practiceEstimate(session(130, 6, { transcript: [...question, missing] }))).toBeNull();
    expect(practiceEstimate(session(130, 6, { transcript: [...transcript, missing] }))).toBeNull();
  });

  test("is not given when no speaking time was measured", () => {
    const { audio } = session(130, 6);
    for (const pauseTotalMs of [0, 5000]) {
      const silent = { ...audio, speakingMs: 0, pauseTotalMs };
      expect(practiceEstimate(session(130, 6, { audio: silent }))).toBeNull();
    }
  });

  test("a corrected transcript changes only the word-based parts", () => {
    const before = session(130, 6);
    const corrected = {
      ...before,
      transcript: applyCorrections(before.transcript, { 1: Array(86).fill("service").join(" ") }),
    };
    expect(estimateParts(before)).toMatchObject({ rate: 100, fillers: 50 });
    expect(estimateParts(corrected)).toEqual({
      ...estimateParts(before),
      rate: 40,
      fillers: 100,
    });
    expect(practiceEstimate(corrected)).toBe(74);
  });
});
