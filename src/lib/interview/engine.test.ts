import { beforeEach, describe, expect, test, vi } from "vitest";
import type { SpeechRecognizer } from "@/lib/speech/recognizer";
import { Interview } from "./engine";

const MINUTE = 60_000;
const QUESTIONS = [
  { text: "Tell me about yourself." },
  { text: "Your CV says: “secret line”.", savedText: "Asked about your CV." },
  { text: "Why should we hire you?" },
  { text: "Do you have any questions for me?" },
];

let clock = 0;
beforeEach(() => {
  clock = 0;
});

function room(recognizer: Partial<SpeechRecognizer> = {}, minutes = 5) {
  return new Interview(
    QUESTIONS,
    minutes * MINUTE,
    {
      load: async () => {},
      transcribe: vi.fn(async () => "Words I said."),
      close: () => {},
      ...recognizer,
    },
    () => clock,
  );
}

/** Lets time pass while the microphone hears a tone or a quiet room. */
function hear(interview: Interview, ms: number, loud: boolean) {
  for (let at = 0; at < ms; at += 100) {
    clock += 100;
    interview.hear(
      Float32Array.from({ length: 1600 }, (_, index) =>
        loud ? 0.2 * Math.sin((2 * Math.PI * 150 * index) / 16_000) : 0,
      ),
    );
  }
}

function speak(interview: Interview, ms: number) {
  hear(interview, 300, false);
  hear(interview, ms, true);
  hear(interview, 800, false);
}

describe("the clock", () => {
  test("starts with the interview and stops while paused", () => {
    const interview = room();
    clock = 9000;
    interview.start();
    clock += MINUTE;
    interview.pause();
    clock += 10 * MINUTE;
    interview.resume();
    clock += MINUTE;
    interview.refresh();
    expect(interview.view().remainingMs).toBe(3 * MINUTE);
    expect(interview.end()).toMatchObject({ durationMs: 2 * MINUTE, overrunMs: 0 });
  });

  test("running over is recorded, and nothing is cut off", () => {
    const interview = room();
    interview.start();
    clock += 5 * MINUTE + 18_000;
    interview.refresh();
    expect(interview.view()).toMatchObject({ paused: false, nearEnd: true, remainingMs: -18_000 });
    expect(interview.end().overrunMs).toBe(18_000);
  });

  test("ending twice gives the same result, and it cannot be resumed", () => {
    const interview = room();
    interview.start();
    clock += MINUTE;
    const result = interview.end();
    clock += MINUTE;
    interview.resume();
    expect(interview.end()).toBe(result);
    expect(interview.view().paused).toBe(true);
  });
});

describe("questions", () => {
  test("go in order, and stop at the closing question", () => {
    const interview = room();
    interview.start();
    const seen = [interview.view().question.text];
    for (let turn = 0; turn < 5; turn += 1) {
      interview.next();
      seen.push(interview.view().question.text);
    }
    expect(seen.slice(0, 4)).toEqual(QUESTIONS.map(({ text }) => text));
    expect(new Set(seen.slice(3)).size).toBe(1);
    expect(interview.view().isClosing).toBe(true);
  });

  test("near the end, the closing question is next", () => {
    const interview = room();
    interview.start();
    clock += 4 * MINUTE;
    interview.next();
    expect(interview.view().isClosing).toBe(true);
  });

  test("cannot move on while paused", () => {
    const interview = room();
    interview.start();
    interview.pause();
    interview.next();
    expect(interview.view().question).toBe(QUESTIONS[0]);
  });
});

describe("listening", () => {
  test("sound is ignored before the start, while paused, and after the end", () => {
    const interview = room();
    speak(interview, 1000);
    interview.start();
    interview.pause();
    speak(interview, 1000);
    interview.end();
    speak(interview, 1000);
    expect(interview.end().audio.speakingMs).toBe(0);
  });

  test("the transcript joins questions and answers, without the CV line", async () => {
    const interview = room();
    await interview.transcriber.load();
    interview.start();
    speak(interview, 2000);
    interview.next();
    speak(interview, 2000);
    expect(interview.view().answering).toBe(true);
    interview.end();
    await interview.transcriber.idle();

    const transcript = interview.transcript();
    expect(transcript.map(({ who, text }) => `${who}: ${text}`)).toEqual([
      "interviewer: Tell me about yourself.",
      "you: Words I said.",
      "interviewer: Asked about your CV.",
      "you: Words I said.",
    ]);
    const times = transcript.map(({ atMs }) => atMs);
    expect(times).toEqual([...times].sort((a, b) => a - b));
  });

  test("time spent paused does not move later lines", async () => {
    const interview = room();
    await interview.transcriber.load();
    interview.start();
    hear(interview, 1000, false);
    interview.pause();
    clock += 10 * MINUTE;
    interview.resume();
    speak(interview, 2000);
    interview.end();
    await interview.transcriber.idle();
    const line = interview.transcript().find(({ who }) => who === "you");
    expect(line!.atMs).toBeGreaterThan(900);
    expect(line!.atMs).toBeLessThan(1500);
  });

  test("without recognition, each spoken answer has one empty line to fill in", async () => {
    const interview = room({ load: () => Promise.reject(new Error("no model")) });
    await interview.transcriber.load();
    interview.start();
    speak(interview, 1000);
    speak(interview, 1000);
    interview.next();
    interview.next();
    speak(interview, 1000);
    const { audio } = interview.end();
    expect(audio.speakingMs).toBeGreaterThan(2500);
    expect(interview.transcript().map(({ who, text }) => [who, text === ""])).toEqual([
      ["interviewer", false],
      ["you", true],
      ["interviewer", false],
      ["interviewer", false],
      ["you", true],
    ]);
  });
});
