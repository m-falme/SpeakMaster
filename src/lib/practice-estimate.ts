import { wordMeasuresOf, type PracticeSession } from "./sessions";

/**
 * The Practice Estimate: guidance from 0 to 100, never a grade. It is worked
 * out here from the saved measurements each time it is shown. No AI model is
 * involved, and it is not stored.
 */

/** What each part counts for, out of 100. */
export const ESTIMATE_WEIGHTS = { rate: 30, fillers: 30, pauses: 20, time: 20 } as const;

export type EstimateParts = Record<keyof typeof ESTIMATE_WEIGHTS, number>;

type Measured = Pick<PracticeSession, "transcript" | "audio" | "overrunMs" | "limitMinutes">;

const clamp = (score: number) => Math.min(100, Math.max(0, score));

/** Words per minute. Full marks from 125 to 155, none at 60 or 250. */
export function rateScore(wordsPerMinute: number): number {
  if (wordsPerMinute < 125) return clamp((100 * (wordsPerMinute - 60)) / (125 - 60));
  if (wordsPerMinute > 155) return clamp((100 * (250 - wordsPerMinute)) / (250 - 155));
  return 100;
}

/** Fillers per speaking minute. Full marks up to 1, none from 11. */
export function fillerScore(fillersPerMinute: number): number {
  return clamp((100 * (11 - fillersPerMinute)) / 10);
}

/** The share of answer time spent in pauses. Null when there was no answer. */
export function pauseScore(speakingMs: number, pauseTotalMs: number): number | null {
  const answerMs = speakingMs + pauseTotalMs;
  if (answerMs <= 0) return null;
  return clamp((100 * (0.5 - pauseTotalMs / answerMs)) / (0.5 - 0.15));
}

/** Time past the chosen limit. Finishing early costs nothing. */
export function timeScore(overrunMs: number, limitMinutes: number): number {
  return overrunMs === 0 ? 100 : clamp(100 * (1 - overrunMs / (limitMinutes * 60_000)));
}

/** All four parts, or null if any is missing. A partial score is never given. */
export function estimateParts(session: Measured): EstimateParts | null {
  const words = wordMeasuresOf(session);
  const { speakingMs, pauseTotalMs } = session.audio;
  const pauses = pauseScore(speakingMs, pauseTotalMs);
  if (!words || words.wordsPerMinute === null || words.fillersPerMinute === null) return null;
  if (pauses === null) return null;
  return {
    rate: rateScore(words.wordsPerMinute),
    fillers: fillerScore(words.fillersPerMinute),
    pauses,
    time: timeScore(session.overrunMs, session.limitMinutes),
  };
}

export function combineParts(parts: EstimateParts): number {
  const { rate, fillers, pauses, time } = ESTIMATE_WEIGHTS;
  const total =
    (rate * parts.rate + fillers * parts.fillers + pauses * parts.pauses + time * parts.time) / 100;
  // Binary fractions can leave an exact half a hair below it, so tidy before rounding half up.
  return Math.round(Number(total.toFixed(6)));
}

export function practiceEstimate(session: Measured): number | null {
  const parts = estimateParts(session);
  return parts && combineParts(parts);
}
