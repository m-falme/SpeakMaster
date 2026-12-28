import type { SpeechRecognizer } from "./recognizer";

export type WhisperRequest =
  | { type: "load"; id: number }
  | { type: "transcribe"; id: number; samples: Float32Array };

export type WhisperReply =
  | { type: "progress"; share: number }
  | { type: "done"; id: number; text: string }
  | { type: "failed"; id: number; reason: string };

type Job = { resolve: (text: string) => void; reject: (reason: Error) => void };

/** Runs Whisper small in a worker thread of this browser. */
export class WhisperRecognizer implements SpeechRecognizer {
  private worker: Worker | null = null;
  private jobs = new Map<number, Job>();
  private nextId = 1;
  private onProgress: (share: number) => void = () => {};

  async load(onProgress: (share: number) => void): Promise<void> {
    this.onProgress = onProgress;
    this.worker = new Worker(new URL("./whisper.worker.ts", import.meta.url), { type: "module" });
    this.worker.onmessage = ({ data }: MessageEvent<WhisperReply>) => this.receive(data);
    this.worker.onerror = () => this.failAll("The speech model could not start.");
    await this.ask((id) => ({ type: "load", id }));
  }

  transcribe(samples: Float32Array): Promise<string> {
    return this.ask((id) => ({ type: "transcribe", id, samples }), [samples.buffer]);
  }

  close(): void {
    this.worker?.terminate();
    this.worker = null;
    this.failAll("Speech recognition was closed.");
  }

  private ask(
    request: (id: number) => WhisperRequest,
    transfer: Transferable[] = [],
  ): Promise<string> {
    const worker = this.worker;
    if (!worker) return Promise.reject(new Error("Speech recognition is not running."));
    return new Promise((resolve, reject) => {
      const id = this.nextId++;
      this.jobs.set(id, { resolve, reject });
      worker.postMessage(request(id), transfer);
    });
  }

  private receive(message: WhisperReply): void {
    if (message.type === "progress") {
      this.onProgress(message.share);
      return;
    }
    const job = this.jobs.get(message.id);
    this.jobs.delete(message.id);
    if (message.type === "done") job?.resolve(message.text);
    else job?.reject(new Error(message.reason));
  }

  private failAll(reason: string): void {
    for (const { reject } of this.jobs.values()) reject(new Error(reason));
    this.jobs.clear();
  }
}
