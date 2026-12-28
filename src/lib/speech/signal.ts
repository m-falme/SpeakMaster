/**
 * Everything measured from the sound itself. It works on 16 kHz mono samples
 * in memory, keeps only numbers, and needs no browser features, so it can be
 * tested with made-up signals.
 */
export const SAMPLE_RATE = 16_000;

const FRAME = 512;
export const FRAME_MS = (FRAME / SAMPLE_RATE) * 1000;

/** A silence this long inside an answer counts as a pause. */
export const PAUSE_MS = 500;
/** Whisper hears 30 seconds at a time, so longer speech is cut before that. */
export const MAX_UTTERANCE_MS = 25_000;

const PAUSE_FRAMES = Math.ceil(PAUSE_MS / FRAME_MS);
const MAX_FRAMES = Math.floor(MAX_UTTERANCE_MS / FRAME_MS);
/** Shorter sounds are clicks and knocks, not speech. */
const MIN_SPEECH_FRAMES = 4;
/** Sound kept on each side of speech, so first and last words are not clipped. */
const PADDING_FRAMES = 6;
/** How far back to look for a quiet place to cut long speech. */
const CUT_SEARCH_FRAMES = 62;

const QUIETEST_DB = -100;
const SPEECH_OVER_NOISE_DB = 10;
const LOWEST_SPEECH_DB = -55;

const PITCH_WINDOW = 1024;
const SHORTEST_LAG = Math.floor(SAMPLE_RATE / 400);
const LONGEST_LAG = Math.ceil(SAMPLE_RATE / 75);
const MIN_PITCH_FRAMES = 30;

export type AudioMeasures = {
  /** Time spent speaking. Pauses and waiting are not included. */
  speakingMs: number;
  pauseCount: number;
  pauseTotalMs: number;
  longestPauseMs: number;
  /** Average speaking level on the 0–100 input scale. Not calibrated decibels. */
  volumeLevel: number | null;
  /** Gap between the louder and quieter parts of the speech, in dB. */
  volumeRangeDb: number | null;
  pitchHz: number | null;
  /** Gap between the higher and lower parts of the voice, in semitones. */
  pitchRangeSemitones: number | null;
};

/** One stretch of speech, on the meter's own clock. */
export type Utterance = { startMs: number; samples: Float32Array };

/** Turns any microphone rate into 16 kHz by averaging. */
export class Downsampler {
  private sum = 0;
  private count = 0;
  private phase = 0;

  constructor(private readonly inputRate: number) {}

  push(input: Float32Array): Float32Array {
    if (this.inputRate === SAMPLE_RATE) return input;
    const output: number[] = [];
    for (const sample of input) {
      this.sum += sample;
      this.count += 1;
      this.phase += SAMPLE_RATE;
      if (this.phase < this.inputRate) continue;
      const average = this.sum / this.count;
      while (this.phase >= this.inputRate) {
        output.push(average);
        this.phase -= this.inputRate;
      }
      this.sum = 0;
      this.count = 0;
    }
    return Float32Array.from(output);
  }
}

type Frame = { samples: Float32Array; db: number };

export class SpeechMeter {
  private rest: Float32Array = new Float32Array(0);
  private previous: Float32Array = new Float32Array(FRAME);
  private frames = 0;
  private db = QUIETEST_DB;
  private noiseDb: number | null = null;

  /** Frames of the current stretch, or the last few quiet ones before it. */
  private held: Frame[] = [];
  private heldFrom = 0;
  private speaking = false;
  private loudRun = 0;
  private quietRun = 0;
  /** Where the speaking time of the current stretch is counted from. */
  private speechFrom = 0;
  /** Where the last stretch of this answer ended, or null before any speech. */
  private lastSpeechEnd: number | null = null;

  private speakingFrames = 0;
  private pauses: number[] = [];
  private levels: number[] = [];
  private pitches: number[] = [];

  constructor(private readonly onUtterance: (utterance: Utterance) => void = () => {}) {}

  get clockMs(): number {
    return this.frames * FRAME_MS;
  }

  /** The current input level, from 0 (silent) to 100. */
  get level(): number {
    return levelOf(this.db);
  }

  get isSpeaking(): boolean {
    return this.speaking;
  }

  get heardInAnswer(): boolean {
    return this.speaking || this.lastSpeechEnd !== null;
  }

  push(input: Float32Array): void {
    const samples = new Float32Array(this.rest.length + input.length);
    samples.set(this.rest);
    samples.set(input, this.rest.length);
    let at = 0;
    for (; at + FRAME <= samples.length; at += FRAME) this.read(samples.slice(at, at + FRAME));
    this.rest = samples.slice(at);
  }

  /** Closes the current answer. The silence before the next one is not a pause. */
  endAnswer(): void {
    if (this.speaking) this.endStretch();
    this.held = [];
    this.loudRun = 0;
    this.lastSpeechEnd = null;
  }

  measures(): AudioMeasures {
    const current = this.speaking ? this.frames - this.quietRun - this.speechFrom : 0;
    const levels = [...this.levels].sort((a, b) => a - b);
    const pitches = [...this.pitches].sort((a, b) => a - b);
    const average = levels.reduce((sum, db) => sum + db, 0) / levels.length;
    const enoughPitch = pitches.length >= MIN_PITCH_FRAMES;

    return {
      speakingMs: Math.round((this.speakingFrames + current) * FRAME_MS),
      pauseCount: this.pauses.length,
      pauseTotalMs: Math.round(this.pauses.reduce((sum, ms) => sum + ms, 0)),
      longestPauseMs: Math.round(Math.max(0, ...this.pauses)),
      volumeLevel: levels.length ? Math.round(levelOf(average)) : null,
      volumeRangeDb: levels.length ? oneDecimal(at(levels, 0.9) - at(levels, 0.1)) : null,
      pitchHz: enoughPitch ? Math.round(at(pitches, 0.5)) : null,
      pitchRangeSemitones: enoughPitch
        ? oneDecimal(12 * Math.log2(at(pitches, 0.9) / at(pitches, 0.1)))
        : null,
    };
  }

  private read(samples: Float32Array): void {
    this.db = loudness(samples);
    const loud = this.isLoud(this.db);

    if (this.held.length === 0) this.heldFrom = this.frames;
    this.held.push({ samples, db: this.db });
    this.frames += 1;
    this.loudRun = loud ? this.loudRun + 1 : 0;

    if (this.speaking) {
      this.quietRun = loud ? 0 : this.quietRun + 1;
      if (loud) this.measureVoice(samples);
      if (this.quietRun >= PAUSE_FRAMES) this.endStretch();
      else if (this.held.length >= MAX_FRAMES) this.cutLongSpeech();
    } else if (this.loudRun >= MIN_SPEECH_FRAMES) {
      this.startStretch();
    } else {
      this.trimHeld(PADDING_FRAMES + this.loudRun);
    }
    this.previous = samples;
  }

  private startStretch(): void {
    const start = this.frames - this.loudRun;
    if (this.lastSpeechEnd !== null) {
      const silence = (start - this.lastSpeechEnd) * FRAME_MS;
      if (silence >= PAUSE_MS) this.pauses.push(silence);
    }
    this.speaking = true;
    this.quietRun = 0;
    this.speechFrom = start;
  }

  private endStretch(): void {
    const end = this.frames - this.quietRun;
    this.speakingFrames += end - this.speechFrom;
    this.lastSpeechEnd = end;
    this.speaking = false;
    this.emit(this.held.length - Math.max(0, this.quietRun - PADDING_FRAMES));
    this.trimHeld(PADDING_FRAMES);
    this.quietRun = 0;
    this.loudRun = 0;
  }

  /** Cuts at the quietest recent moment, so a word is unlikely to be split. */
  private cutLongSpeech(): void {
    const from = this.held.length - CUT_SEARCH_FRAMES;
    let cut = from;
    for (let index = from; index < this.held.length; index += 1) {
      if (this.held[index].db < this.held[cut].db) cut = index;
    }
    this.emit(cut);
    this.held = this.held.slice(cut);
    this.heldFrom += cut;
  }

  private emit(count: number): void {
    const samples = new Float32Array(count * FRAME);
    for (let index = 0; index < count; index += 1) {
      samples.set(this.held[index].samples, index * FRAME);
    }
    this.onUtterance({ startMs: this.heldFrom * FRAME_MS, samples });
  }

  private trimHeld(keep: number): void {
    const extra = this.held.length - keep;
    if (extra <= 0) return;
    this.held = this.held.slice(extra);
    this.heldFrom += extra;
  }

  /** Follows the room's own noise: quickly when it drops, slowly when it rises. */
  private isLoud(db: number): boolean {
    const quiet = Math.max(db, -75);
    if (this.noiseDb === null) this.noiseDb = Math.min(quiet, -45);
    if (quiet < this.noiseDb) this.noiseDb += (quiet - this.noiseDb) * 0.3;
    else this.noiseDb += this.speaking ? 0.004 : 0.02;
    return db > Math.max(this.noiseDb + SPEECH_OVER_NOISE_DB, LOWEST_SPEECH_DB);
  }

  private measureVoice(samples: Float32Array): void {
    this.levels.push(this.db);
    const window = new Float32Array(PITCH_WINDOW);
    window.set(this.previous);
    window.set(samples, FRAME);
    const pitch = pitchOf(window);
    if (pitch !== null) this.pitches.push(pitch);
  }
}

function loudness(samples: Float32Array): number {
  let sum = 0;
  for (const sample of samples) sum += sample * sample;
  return Math.max(QUIETEST_DB, 10 * Math.log10(sum / samples.length || Number.MIN_VALUE));
}

/** Puts −60 dB at 0 and −10 dB at 100. */
function levelOf(db: number): number {
  return Math.min(100, Math.max(0, (db + 60) * 2));
}

/** The repeating rate of a voiced sound, or null when there is no clear one. */
export function pitchOf(window: Float32Array): number | null {
  const half = window.length - LONGEST_LAG;
  const scores: number[] = [];
  let best = 0;
  for (let lag = SHORTEST_LAG; lag <= LONGEST_LAG; lag += 1) {
    let match = 0;
    let first = 0;
    let second = 0;
    for (let index = 0; index < half; index += 1) {
      const a = window[index];
      const b = window[index + lag];
      match += a * b;
      first += a * a;
      second += b * b;
    }
    const score = first && second ? match / Math.sqrt(first * second) : 0;
    scores.push(score);
    best = Math.max(best, score);
  }
  if (best < 0.7) return null;

  // Twice the true lag matches almost as well, so take the first strong peak.
  for (let index = 1; index < scores.length - 1; index += 1) {
    const score = scores[index];
    if (score >= best * 0.9 && score >= scores[index - 1] && score >= scores[index + 1]) {
      return SAMPLE_RATE / (index + SHORTEST_LAG);
    }
  }
  return null;
}

function at(sorted: readonly number[], share: number): number {
  return sorted[Math.round((sorted.length - 1) * share)];
}

const oneDecimal = (value: number) => Math.round(value * 10) / 10;
