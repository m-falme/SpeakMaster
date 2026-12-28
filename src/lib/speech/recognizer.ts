/**
 * The one interface every speech recogniser must fit. The rooms know nothing
 * else about recognition, so another provider can replace Whisper here.
 */
export interface SpeechRecognizer {
  /** Gets ready to listen. `onProgress` reports the share downloaded, 0–1. */
  load(onProgress: (share: number) => void): Promise<void>;
  /** Turns 16 kHz mono speech, up to 30 seconds, into English text. */
  transcribe(samples: Float32Array): Promise<string>;
  close(): void;
}

export type DraftLine = { atMs: number; answer: number; text: string };

export type TranscriberState = {
  status: "loading" | "ready" | "failed";
  /** Share of the speech model downloaded so far, 0–1. */
  progress: number;
  /** Stretches of speech not written down yet. */
  waiting: number;
};

type Piece = { atMs: number; answer: number; samples: Float32Array };

/** Whisper hears 30 seconds at once. This leaves a little room. */
const MAX_SAMPLES = 28 * 16_000;

/**
 * Writes the draft transcript in the background, in order. Speech waits in
 * memory only until it is written, then it is dropped. Speech that could not
 * be written leaves an empty line, so a gap is never hidden.
 */
export class Transcriber {
  readonly lines: DraftLine[] = [];
  state: TranscriberState = { status: "loading", progress: 0, waiting: 0 };

  private queue: Piece[] = [];
  private busy: Piece[] = [];
  private running = false;
  private closed = false;
  private idleCallbacks: (() => void)[] = [];

  constructor(
    private readonly recognizer: SpeechRecognizer,
    private readonly onChange: () => void = () => {},
  ) {}

  async load(): Promise<void> {
    try {
      await this.recognizer.load((progress) => this.update({ progress }));
      if (this.closed) return;
      this.update({ status: "ready", progress: 1 });
      void this.run();
    } catch {
      if (!this.closed) this.fail();
    }
  }

  add(piece: Piece): void {
    if (this.closed) return;
    if (this.state.status === "failed") {
      this.leaveGaps([piece]);
      return;
    }
    this.queue.push(piece);
    this.count();
    void this.run();
  }

  /** Resolves when nothing is waiting to be written. */
  idle(): Promise<void> {
    if (this.state.waiting === 0) return Promise.resolve();
    return new Promise((resolve) => this.idleCallbacks.push(resolve));
  }

  /** Stops now. Anything still waiting becomes an empty line to fill in. */
  close(): void {
    if (this.closed) return;
    this.closed = true;
    this.leaveGaps([...this.busy, ...this.queue]);
    this.queue = [];
    this.busy = [];
    this.count();
    this.recognizer.close();
  }

  private async run(): Promise<void> {
    if (this.running || this.state.status !== "ready") return;
    this.running = true;
    while (this.queue.length > 0 && !this.closed) {
      const pieces = this.takeTogether();
      this.busy = pieces;
      let text: string | null = null;
      try {
        text = cleanText(await this.recognizer.transcribe(join(pieces)));
      } catch {
        // Left as null, so these pieces become a visible gap below.
      }
      if (this.closed) break;
      this.busy = [];
      if (text === null) this.leaveGaps(pieces);
      else if (text) this.lines.push({ atMs: pieces[0].atMs, answer: pieces[0].answer, text });
      this.count();
    }
    this.running = false;
  }

  /** Joins waiting speech from one answer, so a slow computer can catch up. */
  private takeTogether(): Piece[] {
    const pieces = [this.queue.shift()!];
    let size = pieces[0].samples.length;
    while (
      this.queue.length > 0 &&
      this.queue[0].answer === pieces[0].answer &&
      size + this.queue[0].samples.length <= MAX_SAMPLES
    ) {
      size += this.queue[0].samples.length;
      pieces.push(this.queue.shift()!);
    }
    return pieces;
  }

  private fail(): void {
    this.leaveGaps(this.queue);
    this.queue = [];
    this.update({ status: "failed" });
    this.count();
  }

  /** One empty line for each answer is enough to show where text is missing. */
  private leaveGaps(pieces: readonly Piece[]): void {
    for (const { atMs, answer } of pieces) {
      const last = this.lines.at(-1);
      if (last?.answer === answer && last.text === "") continue;
      this.lines.push({ atMs, answer, text: "" });
    }
  }

  private count(): void {
    this.update({ waiting: this.queue.length + this.busy.length });
    if (this.state.waiting > 0) return;
    for (const resolve of this.idleCallbacks.splice(0)) resolve();
  }

  private update(change: Partial<TranscriberState>): void {
    this.state = { ...this.state, ...change };
    this.onChange();
  }
}

/** Removes sound notes such as [BLANK_AUDIO] and (coughs), which are not words. */
export function cleanText(text: string): string {
  const spoken = text
    .replace(/\[[^\]]*\]|\([^)]*\)|\*[^*]*\*|♪/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return /[\p{L}\p{N}]/u.test(spoken) ? spoken : "";
}

function join(pieces: readonly Piece[]): Float32Array {
  if (pieces.length === 1) return pieces[0].samples;
  const all = new Float32Array(pieces.reduce((size, { samples }) => size + samples.length, 0));
  let at = 0;
  for (const { samples } of pieces) {
    all.set(samples, at);
    at += samples.length;
  }
  return all;
}
