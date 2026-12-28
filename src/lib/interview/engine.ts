import type { TranscriptLine } from "@/lib/sessions";
import { Transcriber, type SpeechRecognizer, type TranscriberState } from "@/lib/speech/recognizer";
import { SpeechMeter, type AudioMeasures } from "@/lib/speech/signal";
import type { Question } from "./questions";

/** When this much time is left, the clock changes. */
const NEAR_END_MS = 60_000;
/** The closing question is next once this share of the time, or less, is left. */
const CLOSING_SHARE = 0.15;

export type InterviewView = {
  question: Question;
  isClosing: boolean;
  paused: boolean;
  /** True once the user has started to answer the question on screen. */
  answering: boolean;
  /** The draft of the current answer, as far as it has been written. */
  draft: string;
  remainingMs: number;
  nearEnd: boolean;
  level: number;
  transcriber: TranscriberState;
};

export type InterviewResult = {
  audio: AudioMeasures;
  durationMs: number;
  overrunMs: number;
  startedAt: string;
};

/**
 * One interview: the clock, the prepared questions, and the measurements. It
 * holds no screen code, so the rules can be tested without a browser.
 */
export class Interview {
  readonly transcriber: Transcriber;
  private readonly meter: SpeechMeter;
  private readonly asked: { atMs: number; index: number }[] = [];
  /** Answers with sound that counted as speech. */
  private readonly heard = new Set<number>();
  private index = 0;
  private activeMs = 0;
  private runningSince: number | null = null;
  private startedAt = "";
  private result: InterviewResult | null = null;
  private listeners = new Set<() => void>();
  private current: InterviewView;

  constructor(
    private readonly questions: readonly Question[],
    private readonly limitMs: number,
    recognizer: SpeechRecognizer,
    private readonly now: () => number = () => performance.now(),
  ) {
    this.transcriber = new Transcriber(recognizer, () => this.refresh());
    this.meter = new SpeechMeter(({ startMs, samples }) => {
      this.heard.add(this.index);
      this.transcriber.add({
        // The meter's clock can lag, so place the speech by how long ago it was.
        atMs: Math.max(0, this.elapsedMs() - (this.meter.clockMs - startMs)),
        answer: this.index,
        samples,
      });
    });
    this.current = this.look();
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  view = (): InterviewView => this.current;

  /** Updates what is on screen. Called on a timer while the room is open. */
  refresh = (): void => {
    this.current = this.look();
    for (const listener of this.listeners) listener();
  };

  start(): void {
    if (this.startedAt) return;
    this.startedAt = new Date().toISOString();
    this.runningSince = this.now();
    this.ask();
  }

  /** Sound that arrives while paused, or outside the interview, is ignored. */
  hear(samples: Float32Array): void {
    if (this.runningSince !== null) this.meter.push(samples);
  }

  pause(): void {
    if (this.runningSince === null) return;
    // Closed first, so the break itself is never counted as a pause in speech.
    this.meter.endAnswer();
    this.activeMs = this.elapsedMs();
    this.runningSince = null;
    this.refresh();
  }

  resume(): void {
    if (this.runningSince !== null || !this.startedAt || this.result) return;
    this.runningSince = this.now();
    this.refresh();
  }

  next(): void {
    const last = this.questions.length - 1;
    if (this.runningSince === null || this.index === last) return;
    this.meter.endAnswer();
    this.index = this.isTimeToClose() ? last : this.index + 1;
    this.ask();
  }

  end(): InterviewResult {
    if (this.result) return this.result;
    this.pause();
    this.result = {
      audio: this.meter.measures(),
      durationMs: Math.round(this.activeMs),
      overrunMs: Math.max(0, Math.round(this.activeMs - this.limitMs)),
      startedAt: this.startedAt,
    };
    return this.result;
  }

  /**
   * The questions and the draft answers in order. CV and job description lines
   * are left out. An answer that was heard but never written has an empty line.
   */
  transcript(): TranscriptLine[] {
    return this.asked.flatMap(({ atMs, index }) => {
      const { text, savedText = text } = this.questions[index];
      return [
        { atMs: Math.round(atMs), who: "interviewer" as const, text: savedText },
        ...this.transcriber.lines
          .filter(({ answer }) => answer === index)
          .map((line) => ({ atMs: Math.round(line.atMs), who: "you" as const, text: line.text })),
      ];
    });
  }

  close(): void {
    this.transcriber.close();
    this.listeners.clear();
  }

  private ask(): void {
    this.asked.push({ atMs: this.elapsedMs(), index: this.index });
    this.refresh();
  }

  private elapsedMs(): number {
    return this.activeMs + (this.runningSince === null ? 0 : this.now() - this.runningSince);
  }

  private isTimeToClose(): boolean {
    const enough = Math.max(NEAR_END_MS, this.limitMs * CLOSING_SHARE);
    return this.limitMs - this.elapsedMs() <= enough;
  }

  private look(): InterviewView {
    const remainingMs = this.limitMs - this.elapsedMs();
    return {
      question: this.questions[this.index],
      isClosing: this.index === this.questions.length - 1,
      paused: this.runningSince === null,
      answering: this.heard.has(this.index) || this.meter.isSpeaking,
      draft: this.transcriber.lines
        .filter(({ answer }) => answer === this.index)
        .map(({ text }) => text)
        .filter(Boolean)
        .join(" "),
      remainingMs,
      nearEnd: remainingMs <= NEAR_END_MS,
      level: this.runningSince === null ? 0 : this.meter.level,
      transcriber: this.transcriber.state,
    };
  }
}
