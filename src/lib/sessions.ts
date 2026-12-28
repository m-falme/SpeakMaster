import { cleanCoaching, type Coaching } from "./coaching";
import { MAX_FIELD_LENGTH } from "./profile";
import { DIFFICULTIES, INTERVIEW_TIME, INTERVIEWERS, type Difficulty } from "./rooms";
import type { AudioMeasures } from "./speech/signal";
import { measureWords, type WordMeasures } from "./speech/words";

export type TranscriptLine = {
  /** Time into the session. */
  atMs: number;
  who: "interviewer" | "you";
  /** Empty when speech was heard but could not be written down. */
  text: string;
  /** Written by hand without being spoken, so it is not part of the speech. */
  typed?: true;
};

export type PracticeSession = {
  id: string;
  /** The earlier attempt this one repeats. */
  retryOf: string | null;
  /** Every chosen level, such as "Software Engineering → Backend Engineering". */
  field: string;
  interviewerId: string;
  difficulty: Difficulty;
  limitMinutes: number;
  startedAt: string;
  durationMs: number;
  overrunMs: number;
  audio: AudioMeasures;
  transcript: TranscriptLine[];
  /** False when the speech model could not run in the user's browser. */
  recognized: boolean;
  selfRating: number;
  reflection: string | null;
  correctedAt: string | null;
  /** Null until it is written, and again after a correction. */
  coaching: Coaching | null;
};

/** What is chosen on the setup screen, and repeated by a retry. */
export type SessionSettings = Pick<
  PracticeSession,
  "retryOf" | "field" | "interviewerId" | "difficulty" | "limitMinutes"
>;

export const MAX_REFLECTION = 200;
const MAX_LINES = 1_000;
export const MAX_LINE_LENGTH = 5_000;
const MAX_TRANSCRIPT_LENGTH = 100_000;
/** Longer than any interview, even one that ran well over. */
const MAX_MS = 6 * 60 * 60 * 1000;

/** A new session from a finished interview and the user's own rating of it. */
export function newSession(
  settings: SessionSettings,
  finished: Pick<
    PracticeSession,
    "startedAt" | "durationMs" | "overrunMs" | "audio" | "transcript" | "recognized"
  >,
  rating: Pick<PracticeSession, "selfRating" | "reflection">,
): PracticeSession {
  return { id: crypto.randomUUID(), ...settings, ...finished, ...rating, correctedAt: null, coaching: null };
}

/** The same choices again, pointing back at the session being repeated. */
export function retrySettings(session: PracticeSession): SessionSettings {
  const { id, field, interviewerId, difficulty, limitMinutes } = session;
  return { retryOf: id, field, interviewerId, difficulty, limitMinutes };
}

/** The most specific level, as shown in titles. */
export const fieldName = (path: string) => path.split(" → ").at(-1) ?? path;

/**
 * Word measures for a session, or null when they cannot be trusted: there are
 * no words, or some speech is still missing from the transcript.
 */
export function wordMeasuresOf({
  transcript,
  audio,
}: Pick<PracticeSession, "transcript" | "audio">): WordMeasures | null {
  const spoken = transcript
    .filter(({ who, typed }) => who === "you" && !typed)
    .map(({ text }) => text);
  if (spoken.some((text) => !text.trim())) return null;
  return measureWords(spoken, audio.speakingMs);
}

/** New text for the user's own lines, by position. No text removes the line. */
export type Corrections = Record<number, string>;

/** Applies corrections to the user's lines. The questions never change. */
export function applyCorrections(
  transcript: readonly TranscriptLine[],
  corrections: Corrections,
): TranscriptLine[] {
  return transcript.flatMap((line, index) => {
    const change = corrections[index];
    if (line.who !== "you" || change === undefined) return [line];
    const text = change.trim();
    return text ? [{ ...line, text }] : [];
  });
}

export function cleanCorrections(input: unknown): Corrections | null {
  if (typeof input !== "object" || input === null || Array.isArray(input)) return null;
  const entries = Object.entries(input);
  if (entries.length === 0 || entries.length > MAX_LINES) return null;
  const valid = entries.every(
    ([index, text]) =>
      /^\d{1,4}$/.test(index) && typeof text === "string" && text.length <= MAX_LINE_LENGTH,
  );
  return valid ? Object.fromEntries(entries) : null;
}

/** Checks a session sent by the browser. Anything unexpected is refused. */
export function cleanSession(input: unknown): PracticeSession | null {
  const from = record(input);
  const audio = record(from?.audio);
  if (!from || !audio) return null;

  const difficulty = DIFFICULTIES.find((level) => level === from.difficulty);
  const field = typeof from.field === "string" ? from.field.trim() : "";
  const reflection = typeof from.reflection === "string" ? from.reflection.trim() : "";
  const transcript = cleanTranscript(from.transcript);
  const { min, max } = INTERVIEW_TIME;

  if (
    !isUuid(from.id) ||
    !(from.retryOf === null || isUuid(from.retryOf)) ||
    !field ||
    field.length > MAX_FIELD_LENGTH ||
    !INTERVIEWERS.some(({ id }) => id === from.interviewerId) ||
    !difficulty ||
    !isWhole(from.limitMinutes, min, max) ||
    !isTime(from.startedAt) ||
    !(from.correctedAt === null || isTime(from.correctedAt)) ||
    !isWhole(from.durationMs, 0, MAX_MS) ||
    !isWhole(from.overrunMs, 0, MAX_MS) ||
    !isWhole(audio.speakingMs, 0, MAX_MS) ||
    !isWhole(audio.pauseCount, 0, 100_000) ||
    !isWhole(audio.pauseTotalMs, 0, MAX_MS) ||
    !isWhole(audio.longestPauseMs, 0, MAX_MS) ||
    !isOptional(audio.volumeLevel, 0, 100) ||
    !isOptional(audio.volumeRangeDb, 0, 200) ||
    !isOptional(audio.pitchHz, 0, 1000) ||
    !isOptional(audio.pitchRangeSemitones, 0, 100) ||
    !isWhole(from.selfRating, 0, 100) ||
    typeof from.recognized !== "boolean" ||
    reflection.length > MAX_REFLECTION ||
    !transcript
  ) {
    return null;
  }

  return {
    id: from.id,
    retryOf: from.retryOf,
    field,
    interviewerId: from.interviewerId as string,
    difficulty,
    limitMinutes: from.limitMinutes,
    startedAt: from.startedAt,
    durationMs: from.durationMs,
    overrunMs: from.overrunMs,
    audio: {
      speakingMs: audio.speakingMs,
      pauseCount: audio.pauseCount,
      pauseTotalMs: audio.pauseTotalMs,
      longestPauseMs: audio.longestPauseMs,
      volumeLevel: audio.volumeLevel,
      volumeRangeDb: audio.volumeRangeDb,
      pitchHz: audio.pitchHz,
      pitchRangeSemitones: audio.pitchRangeSemitones,
    },
    transcript,
    recognized: from.recognized,
    selfRating: from.selfRating,
    reflection: reflection || null,
    correctedAt: from.correctedAt,
    // Coaching is only ever written on the server.
    coaching: null,
  };
}

function cleanTranscript(input: unknown): TranscriptLine[] | null {
  if (!Array.isArray(input) || input.length > MAX_LINES) return null;
  const lines: TranscriptLine[] = [];
  let length = 0;
  for (const item of input) {
    const line = record(item);
    if (
      !line ||
      !isWhole(line.atMs, 0, MAX_MS) ||
      (line.who !== "interviewer" && line.who !== "you") ||
      typeof line.text !== "string" ||
      line.text.length > MAX_LINE_LENGTH
    ) {
      return null;
    }
    length += line.text.length;
    lines.push({
      atMs: line.atMs,
      who: line.who,
      text: line.text,
      ...(line.typed === true && { typed: true }),
    });
  }
  return length <= MAX_TRANSCRIPT_LENGTH ? lines : null;
}

/** The word columns are kept beside the transcript for later progress charts. */
export function wordColumns(session: Pick<PracticeSession, "transcript" | "audio">) {
  const words = wordMeasuresOf(session);
  return {
    word_count: words?.wordCount ?? null,
    words_per_minute: words?.wordsPerMinute ?? null,
    filler_count: words?.fillerCount ?? null,
    fillers_per_minute: words?.fillersPerMinute ?? null,
  };
}

/** One row of `practice_sessions`, without the word columns and the coaching. */
export type SessionRow = {
  id: string;
  retry_of: string | null;
  field: string;
  interviewer_id: string;
  difficulty: Difficulty;
  limit_minutes: number;
  started_at: string;
  duration_ms: number;
  overrun_ms: number;
  speaking_ms: number;
  pause_count: number;
  pause_total_ms: number;
  longest_pause_ms: number;
  volume_level: number | null;
  volume_range_db: number | null;
  pitch_hz: number | null;
  pitch_range_semitones: number | null;
  transcript: TranscriptLine[];
  recognized: boolean;
  self_rating: number;
  reflection: string | null;
  corrected_at: string | null;
};

export function toRow(session: PracticeSession): SessionRow {
  const { audio } = session;
  return {
    id: session.id,
    retry_of: session.retryOf,
    field: session.field,
    interviewer_id: session.interviewerId,
    difficulty: session.difficulty,
    limit_minutes: session.limitMinutes,
    started_at: session.startedAt,
    duration_ms: session.durationMs,
    overrun_ms: session.overrunMs,
    speaking_ms: audio.speakingMs,
    pause_count: audio.pauseCount,
    pause_total_ms: audio.pauseTotalMs,
    longest_pause_ms: audio.longestPauseMs,
    volume_level: audio.volumeLevel,
    volume_range_db: audio.volumeRangeDb,
    pitch_hz: audio.pitchHz,
    pitch_range_semitones: audio.pitchRangeSemitones,
    transcript: session.transcript,
    recognized: session.recognized,
    self_rating: session.selfRating,
    reflection: session.reflection,
    corrected_at: session.correctedAt,
  };
}

export function fromRow(row: SessionRow & { coaching?: unknown }): PracticeSession {
  return {
    id: row.id,
    retryOf: row.retry_of,
    field: row.field,
    interviewerId: row.interviewer_id,
    difficulty: row.difficulty,
    limitMinutes: row.limit_minutes,
    startedAt: row.started_at,
    durationMs: row.duration_ms,
    overrunMs: row.overrun_ms,
    audio: {
      speakingMs: row.speaking_ms,
      pauseCount: row.pause_count,
      pauseTotalMs: row.pause_total_ms,
      longestPauseMs: row.longest_pause_ms,
      volumeLevel: row.volume_level,
      volumeRangeDb: row.volume_range_db,
      pitchHz: row.pitch_hz,
      pitchRangeSemitones: row.pitch_range_semitones,
    },
    transcript: row.transcript,
    recognized: row.recognized,
    selfRating: row.self_rating,
    reflection: row.reflection,
    correctedAt: row.corrected_at,
    coaching: cleanCoaching(row.coaching),
  };
}

/** 318000 becomes "5m 18s". */
export function shortTime(ms: number): string {
  const seconds = Math.round(ms / 1000);
  return `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
}

/** 318000 becomes "5:18". */
export function clockTime(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

export function isUuid(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)
  );
}

function record(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function isWhole(value: unknown, min: number, max: number): value is number {
  return Number.isInteger(value) && (value as number) >= min && (value as number) <= max;
}

function isOptional(value: unknown, min: number, max: number): value is number | null {
  return (
    value === null ||
    (typeof value === "number" && Number.isFinite(value) && value >= min && value <= max)
  );
}

function isTime(value: unknown): value is string {
  return typeof value === "string" && value.length <= 40 && !Number.isNaN(Date.parse(value));
}
