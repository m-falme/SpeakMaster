import { expect, test, vi } from "vitest";
import { cleanText, Transcriber, type SpeechRecognizer } from "./recognizer";

const speech = (seconds = 1) => new Float32Array(16_000 * seconds);

/** A recogniser whose model and answers arrive when the test says so. */
function controlled() {
  let ready!: () => void;
  let broken!: (reason: Error) => void;
  const answers: ((text: string | Error) => void)[] = [];
  const recognizer = {
    load: vi.fn(
      () =>
        new Promise<void>((resolve, reject) => {
          ready = resolve;
          broken = reject;
        }),
    ),
    transcribe: vi.fn(
      () =>
        new Promise<string>((resolve, reject) => {
          answers.push((text) => (text instanceof Error ? reject(text) : resolve(text)));
        }),
    ),
    close: vi.fn(),
  } satisfies SpeechRecognizer;
  return { recognizer, answers, ready: () => ready(), fail: () => broken(new Error("no model")) };
}

const settle = () => new Promise((resolve) => setTimeout(resolve));

test("speech from before the model is ready is kept and written in order", async () => {
  const { recognizer, answers, ready } = controlled();
  const transcriber = new Transcriber(recognizer);
  void transcriber.load();
  transcriber.add({ atMs: 0, answer: 0, samples: speech() });
  transcriber.add({ atMs: 5000, answer: 1, samples: speech() });
  expect(transcriber.state).toMatchObject({ status: "loading", waiting: 2 });

  ready();
  await settle();
  answers[0]("First answer.");
  await settle();
  answers[1]("Second answer.");
  await transcriber.idle();
  expect(transcriber.lines).toEqual([
    { atMs: 0, answer: 0, text: "First answer." },
    { atMs: 5000, answer: 1, text: "Second answer." },
  ]);
  expect(transcriber.state.waiting).toBe(0);
});

test("waiting speech is joined within one answer, but never past 28 seconds", async () => {
  const { recognizer, answers, ready } = controlled();
  const transcriber = new Transcriber(recognizer);
  void transcriber.load();
  for (const answer of [0, 0, 0, 1]) {
    transcriber.add({ atMs: 0, answer, samples: speech(12) });
  }
  ready();
  for (let index = 0; index < 3; index += 1) {
    await settle();
    answers[index]("text");
  }
  await transcriber.idle();
  const lengths = recognizer.transcribe.mock.calls.map(
    ([samples]: Float32Array[]) => samples.length / 16_000,
  );
  expect(lengths).toEqual([24, 12, 12]);
});

test("a model that cannot load leaves one visible gap for each answer", async () => {
  const { recognizer, fail } = controlled();
  const transcriber = new Transcriber(recognizer);
  const loading = transcriber.load();
  transcriber.add({ atMs: 100, answer: 0, samples: speech() });
  fail();
  await loading;
  transcriber.add({ atMs: 900, answer: 0, samples: speech() });
  transcriber.add({ atMs: 2000, answer: 1, samples: speech() });

  expect(transcriber.state).toMatchObject({ status: "failed", waiting: 0 });
  expect(transcriber.lines).toEqual([
    { atMs: 100, answer: 0, text: "" },
    { atMs: 2000, answer: 1, text: "" },
  ]);
  await transcriber.idle();
});

test("one failed stretch is a gap, and the next is still written", async () => {
  const { recognizer, answers, ready } = controlled();
  const transcriber = new Transcriber(recognizer);
  void transcriber.load();
  ready();
  await settle();
  transcriber.add({ atMs: 0, answer: 0, samples: speech() });
  answers[0](new Error("out of memory"));
  await settle();
  transcriber.add({ atMs: 5000, answer: 0, samples: speech() });
  answers[1]("Still here.");
  await transcriber.idle();
  expect(transcriber.lines.map(({ text }) => text)).toEqual(["", "Still here."]);
});

test("closing stops the model, frees anyone waiting, and marks unwritten speech", async () => {
  const { recognizer, ready } = controlled();
  const transcriber = new Transcriber(recognizer);
  void transcriber.load();
  ready();
  await settle();
  transcriber.add({ atMs: 0, answer: 0, samples: speech() });
  const idle = transcriber.idle();
  transcriber.close();
  transcriber.close();
  await idle;
  expect(transcriber.lines).toEqual([{ atMs: 0, answer: 0, text: "" }]);
  expect(recognizer.close).toHaveBeenCalledOnce();
});

test("sound notes are not words", () => {
  expect(cleanText(" [BLANK_AUDIO] ")).toBe("");
  expect(cleanText("(coughs) Thank  you. ♪")).toBe("Thank you.");
  expect(cleanText(" . ")).toBe("");
});
