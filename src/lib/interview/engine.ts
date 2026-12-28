import type { TranscriptLine } from "@/lib/sessions";
import { Transcriber, type SpeechRecognizer, type TranscriberState } from "@/lib/speech/recognizer";
import { PAUSE_MS, SAMPLE_RATE, SpeechMeter, type AudioMeasures } from "@/lib/speech/signal";
import { hasNoQuestion, isPass } from "./answers";
import type { LiveInterviewer, LiveLine } from "./live";
import type { Question } from "./questions";

/** When this much time is left, the clock changes. */
const NEAR_END_MS = 60_000;
/** The closing question is next once this share of the time, or less, is left. */
const CLOSING_SHARE = 0.15;
/** After speaking, this much quiet means the answer is finished. */
export const QUIET_MS = 3_000;
/**
 * Without a transcript, sound this long counts as an answer. It includes the
 * half second of quiet that ends it, so a cough alone does not move things on.
 */
const LEAST_UNWRITTEN_MS = 1_200;
/** The longest wait for a slow computer to write the answer down. */
const WRITING_MS = 8_000;
/** Live lines are given up on after this many failures in a row. */
const MOST_FAILURES = 2;

export const FAREWELL: Question = {
  text: "Thank you for coming in today. That is the end of our interview.",
};
export const NO_LIVE_REPLY: Question = {
  text: "Thank you. Live replies are unavailable, so I cannot answer a question here. That is the end of our interview.",
};

/** A follow-up is always one question about the answer before it. */
type TurnKind = "prepared" | "follow-up" | "closing" | "farewell";

type Turn = {
  kind: TurnKind;
  question: Question;
  atMs: number;
  /** Speech heard so far, including the short quiet that ends each stretch. */
  spokenMs: number;
  /** Answers written by hand instead of spoken. */
  written: { atMs: number; text: string }[];
};

export type InterviewView = {
  question: Question;
  kind: TurnKind;
  isClosing: boolean;
  paused: boolean;
  /** True once the user has started to answer the question on screen. */
  answering: boolean;
  /** The answer is finished and the interviewer's next line is on its way. */
  thinking: boolean;
  /** The interviewer has closed the interview. */
  over: boolean;
  /** Whether live lines can be asked for, and whether the last one failed. */
  live: "on" | "failed" | "off";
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
 * One interview: the clock, whose turn it is, and the measurements. It holds no
 * screen code, so the rules can be tested without a browser.
 */
export class Interview {
  readonly transcriber: Transcriber;
  private readonly meter: SpeechMeter;
  /** Everything the interviewer has said. A place here also names an answer. */
  private readonly turns: Turn[] = [];
  /** The last prepared question asked. Follow-ups do not move it. */
  private index = 0;
  private activeMs = 0;
  private runningSince: number | null = null;
  private startedAt = "";
  private over = false;
  private result: InterviewResult | null = null;

  /** When speech was last heard in this answer, on the interview's clock. */
  private lastSpokeMs: number | null = null;
  /** Set while the interviewer works out the next line. Aborted if it is not wanted. */
  private thinking: AbortController | null = null;
  private writing = false;
  private failures = 0;

  private listeners = new Set<() => void>();
  private current: InterviewView;

  constructor(
    private readonly questions: readonly Question[],
    private readonly limitMs: number,
    recognizer: SpeechRecognizer,
    /** Null when live AI is not set up. The prepared questions still work. */
    private readonly live: LiveInterviewer | null = null,
    private readonly now: () => number = () => performance.now(),
  ) {
    this.transcriber = new Transcriber(recognizer, () => this.refresh());
    this.meter = new SpeechMeter(({ startMs, samples }) => {
      this.transcriber.add({
        // The meter's clock can lag, so place the speech by how long ago it was.
        atMs: Math.max(0, this.elapsedMs() - (this.meter.clockMs - startMs)),
        answer: this.turns.length - 1,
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
    this.say("prepared", this.questions[0]);
  }

  /** Sound that arrives while paused, or outside the interview, is ignored. */
  hear(samples: Float32Array): void {
    if (this.runningSince === null) return;
    this.meter.push(samples);
    if (this.meter.isSpeaking) {
      this.lastSpokeMs = this.elapsedMs();
      this.turn.spokenMs += (samples.length / SAMPLE_RATE) * 1000;
      // Speaking again means the answer was not finished after all.
      this.stopThinking();
      return;
    }
    if (this.thinking || this.writing || this.lastSpokeMs === null) return;
    // The meter only reports silence once it has lasted for PAUSE_MS.
    if (this.elapsedMs() - this.lastSpokeMs + PAUSE_MS >= QUIET_MS) void this.takeTurn();
  }

  /** Holds the interviewer back while the user is writing an answer. */
  setWriting(writing: boolean): void {
    this.writing = writing;
    if (writing) this.stopThinking();
  }

  /** A written answer is finished as soon as it is sent. */
  write(text: string): void {
    const answer = text.trim();
    if (!answer || this.runningSince === null) return;
    this.stopThinking();
    this.turn.written.push({ atMs: this.elapsedMs(), text: answer });
    void this.takeTurn();
  }

  pause(): void {
    if (this.runningSince === null) return;
    this.stopThinking();
    // Closed first, so the break itself is never counted as a pause in speech.
    this.meter.endAnswer();
    this.activeMs = this.elapsedMs();
    this.runningSince = null;
    this.refresh();
  }

  resume(): void {
    if (this.runningSince !== null || !this.startedAt || this.over || this.result) return;
    this.runningSince = this.now();
    // Someone who had already answered gets the full quiet time again.
    const answered = this.lastSpokeMs !== null || this.turn.written.length > 0;
    this.lastSpokeMs = answered ? this.elapsedMs() : null;
    this.refresh();
  }

  /** Moves on by hand, always to a prepared question. */
  next(): void {
    if (this.runningSince === null || this.turn.kind === "closing") return;
    this.stopThinking();
    this.askPrepared();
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
   * are left out. An answer that was heard but never written has an empty line,
   * which a written answer fills. Any other written answer is marked, because
   * words that were not spoken must not count towards the speaking rate.
   */
  transcript(): TranscriptLine[] {
    return this.turns.flatMap(({ atMs, question, written }, index) => {
      const answers = this.spokenLines(index).map(
        (line): TranscriptLine => ({ atMs: Math.round(line.atMs), who: "you", text: line.text }),
      );
      for (const { atMs, text } of written) {
        const gap = answers.find((line) => !line.text);
        if (gap) gap.text = text;
        else answers.push({ atMs: Math.round(atMs), who: "you", text, typed: true });
      }
      return [
        {
          atMs: Math.round(atMs),
          who: "interviewer" as const,
          text: question.savedText ?? question.text,
        },
        ...answers,
      ];
    });
  }

  close(): void {
    this.stopThinking();
    this.transcriber.close();
    this.listeners.clear();
  }

  private get turn(): Turn {
    return this.turns[this.turns.length - 1];
  }

  private spokenLines(index: number) {
    return this.transcriber.lines.filter(({ answer }) => answer === index);
  }

  private answerTo(index: number): string {
    return [...this.spokenLines(index), ...this.turns[index].written]
      .map(({ text }) => text)
      .filter(Boolean)
      .join(" ");
  }

  private say(kind: TurnKind, question: Question): void {
    this.meter.endAnswer();
    this.lastSpokeMs = null;
    this.turns.push({ kind, question, atMs: this.elapsedMs(), spokenMs: 0, written: [] });
    this.refresh();
  }

  private askPrepared(): void {
    const last = this.questions.length - 1;
    this.index = this.isTimeToClose() ? last : Math.min(last, this.index + 1);
    this.say(this.index === last ? "closing" : "prepared", this.questions[this.index]);
  }

  private stopThinking(): void {
    this.thinking?.abort();
    this.thinking = null;
  }

  /** The answer is finished: works out what the interviewer says next. */
  private async takeTurn(): Promise<void> {
    const index = this.turns.length - 1;
    const turn = this.turn;
    const byHand = turn.written.length > 0;
    const canRead = byHand || this.transcriber.state.status === "ready";
    if (!canRead && turn.spokenMs < LEAST_UNWRITTEN_MS) {
      this.lastSpokeMs = null;
      return;
    }

    const attempt = new AbortController();
    const { signal } = attempt;
    this.thinking = attempt;
    const finishedMs = this.elapsedMs();
    this.refresh();

    if (canRead && !byHand) await this.untilWritten(signal);
    if (signal.aborted) return;

    const answer = this.answerTo(index);
    const isWhole =
      byHand ||
      (canRead &&
        this.transcriber.state.waiting === 0 &&
        this.spokenLines(index).every(({ text }) => text));
    if (isWhole && !answer) {
      // It was a noise, not words, so the user still has the floor.
      this.thinking = null;
      this.lastSpokeMs = null;
      this.refresh();
      return;
    }

    if (turn.kind === "closing") {
      const nothingAsked = isWhole && (isPass(answer) || hasNoQuestion(answer));
      const reply = nothingAsked || !isWhole ? null : await this.askLive(index, answer, signal);
      if (signal.aborted) return;
      this.thinking = null;
      this.finish(
        nothingAsked ? FAREWELL : reply?.status === "line" ? reply.question : NO_LIVE_REPLY,
        finishedMs,
      );
      return;
    }

    const mayFollowUp =
      turn.kind === "prepared" && isWhole && !isPass(answer) && !this.isTimeToClose();
    const reply = mayFollowUp ? await this.askLive(index, answer, signal) : null;
    if (signal.aborted) return;
    this.thinking = null;
    if (reply?.status === "line" && !this.isTimeToClose()) this.say("follow-up", reply.question);
    else this.askPrepared();
  }

  private async askLive(
    index: number,
    answer: string,
    signal: AbortSignal,
  ): Promise<LiveLine | null> {
    if (!this.live || this.failures >= MOST_FAILURES) return null;
    const { kind, question } = this.turns[index];
    const earlier = this.turns
      .slice(0, index)
      .map((turn, at) => ({ question: turn.question, answer: this.answerTo(at) }))
      .filter((turn) => turn.answer);
    const reply = await this.live(
      { kind: kind === "closing" ? "closing" : "follow-up", question, answer, earlier },
      signal,
    ).catch((): LiveLine => ({ status: "unavailable" }));
    if (!signal.aborted) this.failures = reply.status === "unavailable" ? this.failures + 1 : 0;
    return reply;
  }

  /** The interviewer's last words. The wait for them, and reading them, is not practice. */
  private finish(question: Question, finishedMs: number): void {
    this.activeMs = finishedMs;
    this.runningSince = null;
    this.over = true;
    this.say("farewell", question);
  }

  /** Resolves once the answer is written, has taken too long, or is not needed. */
  private untilWritten(signal: AbortSignal): Promise<void> {
    return new Promise((resolve) => {
      const timer = setTimeout(resolve, WRITING_MS);
      const done = () => {
        clearTimeout(timer);
        resolve();
      };
      signal.addEventListener("abort", done, { once: true });
      void this.transcriber.idle().then(done);
    });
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
    const index = this.turns.length - 1;
    const turn = this.turns.at(-1);
    return {
      question: turn?.question ?? this.questions[0],
      kind: turn?.kind ?? "prepared",
      isClosing: turn?.kind === "closing",
      paused: this.runningSince === null,
      answering: (turn?.spokenMs ?? 0) > 0 || (turn?.written.length ?? 0) > 0,
      thinking: this.thinking !== null,
      over: this.over,
      live: !this.live ? "off" : this.failures > 0 ? "failed" : "on",
      draft: turn ? this.answerTo(index) : "",
      remainingMs,
      nearEnd: remainingMs <= NEAR_END_MS,
      level: this.runningSince === null ? 0 : this.meter.level,
      transcriber: this.transcriber.state,
    };
  }
}
