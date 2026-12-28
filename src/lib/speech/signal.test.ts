import { describe, expect, test } from "vitest";
import {
  Downsampler,
  FRAME_MS,
  MAX_UTTERANCE_MS,
  pitchOf,
  SAMPLE_RATE,
  SpeechMeter,
  type Utterance,
} from "./signal";

/** A voice-like tone: a base pitch with two overtones. */
function voice(ms: number, hz = 140, volume = 0.2): Float32Array {
  return Float32Array.from({ length: (ms / 1000) * SAMPLE_RATE }, (_, index) => {
    const angle = (2 * Math.PI * hz * index) / SAMPLE_RATE;
    return volume * (Math.sin(angle) + 0.5 * Math.sin(2 * angle) + 0.3 * Math.sin(3 * angle));
  });
}

/** A quiet room: a repeatable hiss at about −70 dB. */
function silence(ms: number): Float32Array {
  let seed = 7;
  return Float32Array.from({ length: (ms / 1000) * SAMPLE_RATE }, () => {
    seed = (seed * 16807) % 2147483647;
    return ((seed / 2147483647) * 2 - 1) * 0.0005;
  });
}

function measure(...parts: Float32Array[]) {
  const utterances: Utterance[] = [];
  const meter = new SpeechMeter((utterance) => utterances.push(utterance));
  for (const part of parts) meter.push(part);
  meter.endAnswer();
  return { ...meter.measures(), utterances };
}

const near = (value: number, expected: number, within: number) =>
  expect(Math.abs(value - expected)).toBeLessThanOrEqual(within);

describe("speaking time and pauses", () => {
  test("a silence inside an answer is a pause, and is not speaking time", () => {
    const result = measure(silence(500), voice(2000), silence(1200), voice(1000), silence(700));
    near(result.speakingMs, 3000, 4 * FRAME_MS);
    expect(result.pauseCount).toBe(1);
    near(result.pauseTotalMs, 1200, 3 * FRAME_MS);
    expect(result.longestPauseMs).toBe(result.pauseTotalMs);
    expect(result.utterances).toHaveLength(2);
  });

  test("a short gap between words is not a pause", () => {
    const result = measure(silence(500), voice(800), silence(250), voice(800), silence(700));
    expect(result.pauseCount).toBe(0);
    expect(result.utterances).toHaveLength(1);
  });

  test("the silence between two answers is not a pause", () => {
    const meter = new SpeechMeter();
    meter.push(silence(500));
    meter.push(voice(1000));
    meter.push(silence(2000));
    meter.endAnswer();
    meter.push(silence(3000));
    meter.push(voice(1000));
    meter.endAnswer();
    expect(meter.measures().pauseCount).toBe(0);
  });

  test("a quiet room and a short knock are not speech", () => {
    const result = measure(silence(3000), voice(60), silence(2000));
    expect(result).toMatchObject({ speakingMs: 0, pauseCount: 0, volumeLevel: null, pitchHz: null });
    expect(result.utterances).toEqual([]);
  });
});

describe("speech handed to the recogniser", () => {
  test("keeps a little sound on each side, with the right start time", () => {
    const [utterance] = measure(silence(1000), voice(1500), silence(1000)).utterances;
    near(utterance.startMs, 1000, 8 * FRAME_MS);
    const length = (utterance.samples.length / SAMPLE_RATE) * 1000;
    expect(length).toBeGreaterThan(1500);
    expect(length).toBeLessThan(2100);
  });

  test("very long speech is cut below Whisper's limit without losing any", () => {
    const { utterances, speakingMs } = measure(silence(500), voice(60_000), silence(1000));
    const lengths = utterances.map(({ samples }) => (samples.length / SAMPLE_RATE) * 1000);
    expect(utterances.length).toBeGreaterThan(2);
    expect(Math.max(...lengths)).toBeLessThanOrEqual(MAX_UTTERANCE_MS);
    expect(lengths.reduce((sum, ms) => sum + ms, 0)).toBeGreaterThanOrEqual(60_000);
    near(speakingMs, 60_000, 4 * FRAME_MS);
  });
});

describe("volume and pitch", () => {
  test("louder speech has a higher level", () => {
    const level = (volume: number) =>
      measure(silence(500), voice(2000, 140, volume), silence(700)).volumeLevel!;
    expect(level(0.3)).toBeGreaterThan(level(0.03));
  });

  test.each([95, 140, 220])("finds a %i Hz voice", (hz) => {
    near(measure(silence(500), voice(2000, hz), silence(700)).pitchHz!, hz, hz * 0.03);
  });

  test("a changing voice has a pitch range, in semitones", () => {
    const steady = measure(silence(500), voice(3000, 120), silence(700));
    const varied = measure(silence(500), voice(1500, 120), voice(1500, 240), silence(700));
    expect(steady.pitchRangeSemitones).toBeLessThan(1);
    near(varied.pitchRangeSemitones!, 12, 1);
  });

  test("hiss has no pitch", () => {
    expect(pitchOf(silence(64))).toBeNull();
  });
});

test.each([48_000, 44_100, 16_000])("%i Hz sound becomes 16 kHz", (rate) => {
  const downsampler = new Downsampler(rate);
  let count = 0;
  for (let sent = 0; sent < rate; sent += 1000) {
    count += downsampler.push(new Float32Array(Math.min(1000, rate - sent)).fill(0.5)).length;
  }
  near(count, SAMPLE_RATE, 1);
});
