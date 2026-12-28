import { beforeEach, describe, expect, test, vi } from "vitest";
import type { SpeechRecognizer } from "@/lib/speech/recognizer";
import { FAREWELL, Interview, NO_LIVE_REPLY } from "./engine";
import type { LiveInterviewer, LiveLine } from "./live";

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

function room(
  recognizer: Partial<SpeechRecognizer> = {},
  minutes = 5,
  live: LiveInterviewer | null = null,
) {
  return new Interview(
    QUESTIONS,
    minutes * MINUTE,
    {
      load: async () => {},
      transcribe: vi.fn(async () => "Words I said."),
      close: () => {},
      ...recognizer,
    },
    live,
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

describe("taking turns", () => {
  const line = (text: string): LiveLine => ({ status: "line", question: { text } });
  /** Lets promises that are already settled run. */
  const settle = () => new Promise((resolve) => setTimeout(resolve));

  async function ready(says: string | (() => Promise<string>), live: LiveInterviewer | null) {
    const transcribe = typeof says === "string" ? async () => says : says;
    const interview = room({ transcribe }, 10, live);
    await interview.transcriber.load();
    interview.start();
    return interview;
  }
  async function answer(interview: Interview, quietMs = 3200) {
    hear(interview, 300, false);
    hear(interview, 1500, true);
    hear(interview, 1000, false);
    await settle();
    hear(interview, quietMs - 1000, false);
    await settle();
  }

  test("after an answer and three seconds of quiet, a follow-up is asked", async () => {
    const live = vi.fn(async () => line("Which part did you build?"));
    const interview = await ready("I built a payments service.", live);
    await answer(interview, 2700);
    expect(live).not.toHaveBeenCalled();
    hear(interview, 500, false);
    await settle();
    expect(live).toHaveBeenCalledWith(
      {
        kind: "follow-up",
        question: QUESTIONS[0],
        answer: "I built a payments service.",
        earlier: [],
      },
      expect.any(AbortSignal),
    );
    expect(interview.view()).toMatchObject({
      kind: "follow-up",
      question: { text: "Which part did you build?" },
      answering: false,
      draft: "",
    });
  });

  test("there is one follow-up at most, then the next prepared question", async () => {
    const live = vi.fn(async () => line("And then?"));
    const interview = await ready("Some words.", live);
    await answer(interview);
    await answer(interview);
    expect(live).toHaveBeenCalledTimes(1);
    expect(interview.view()).toMatchObject({ kind: "prepared", question: QUESTIONS[1] });
  });

  test("silence before any answer never moves on", async () => {
    const interview = await ready("Words.", null);
    hear(interview, 30_000, false);
    await settle();
    expect(interview.view().question).toBe(QUESTIONS[0]);
  });

  test("a noise that is not words leaves the user with the floor", async () => {
    const interview = await ready("[BLANK_AUDIO]", null);
    await answer(interview);
    expect(interview.view()).toMatchObject({ question: QUESTIONS[0], thinking: false });
  });

  test("a pass, spoken or written, gets no follow-up", async () => {
    const live = vi.fn(async () => line("Why?"));
    const interview = await ready("Um, pass.", live);
    await answer(interview);
    expect(interview.view().question).toBe(QUESTIONS[1]);
    interview.write(" pass ");
    await settle();
    expect(interview.view().question).toBe(QUESTIONS[2]);
    expect(live).not.toHaveBeenCalled();
  });

  test("speaking again cancels a follow-up that is on its way", async () => {
    let signal: AbortSignal | undefined;
    const live = vi.fn((_: unknown, given: AbortSignal) => {
      signal = given;
      return new Promise<LiveLine>(() => {});
    });
    const interview = await ready("Some words.", live);
    await answer(interview);
    expect(interview.view().thinking).toBe(true);
    hear(interview, 1000, true);
    interview.refresh();
    expect(signal!.aborted).toBe(true);
    expect(interview.view()).toMatchObject({ thinking: false, question: QUESTIONS[0] });
  });

  test("a late reply is ignored after Next Question or a pause", async () => {
    for (const act of ["next", "pause"] as const) {
      let reply: (given: LiveLine) => void = () => {};
      const interview = await ready("Some words.", () => new Promise((resolve) => (reply = resolve)));
      await answer(interview);
      interview[act]();
      const before = interview.view().question;
      reply(line("Too late?"));
      await settle();
      expect(interview.view().question).toBe(before);
      expect(before).toBe(QUESTIONS[act === "next" ? 1 : 0]);
    }
  });

  test("an answer given before a pause is still finished after it", async () => {
    const interview = await ready("Some words.", null);
    hear(interview, 1500, true);
    hear(interview, 1000, false);
    interview.pause();
    clock += MINUTE;
    interview.resume();
    hear(interview, 1000, false);
    await settle();
    expect(interview.view().question).toBe(QUESTIONS[0]);
    hear(interview, 2500, false);
    await settle();
    expect(interview.view().question).toBe(QUESTIONS[1]);
  });

  test("without live AI, prepared questions follow and are never called follow-ups", async () => {
    const interview = await ready("Some words.", null);
    expect(interview.view().live).toBe("off");
    await answer(interview);
    expect(interview.view()).toMatchObject({ kind: "prepared", question: QUESTIONS[1] });
  });

  test("a failing model is reported, and given up on after two tries", async () => {
    const live = vi.fn(async () => ({ status: "unavailable" }) as LiveLine);
    const interview = await ready("Some words.", live);
    await answer(interview);
    expect(interview.view()).toMatchObject({ live: "failed", question: QUESTIONS[1] });
    await answer(interview);
    await answer(interview);
    expect(live).toHaveBeenCalledTimes(2);
    expect(interview.view().isClosing).toBe(true);
  });

  test("without a transcript, a cough does not move on but an answer does", async () => {
    const interview = room({ load: () => Promise.reject(new Error("no model")) }, 10);
    await interview.transcriber.load();
    interview.start();
    hear(interview, 200, true);
    hear(interview, 5000, false);
    await settle();
    expect(interview.view().question).toBe(QUESTIONS[0]);
    hear(interview, 1500, true);
    hear(interview, 3500, false);
    await settle();
    expect(interview.view().question).toBe(QUESTIONS[1]);
  });

  test("nothing is asked while the user is writing", async () => {
    const interview = await ready("Some words.", null);
    hear(interview, 1500, true);
    interview.setWriting(true);
    hear(interview, 10_000, false);
    await settle();
    expect(interview.view().question).toBe(QUESTIONS[0]);
  });

  test("no follow-up is asked once the closing question is due", async () => {
    const live = vi.fn(async () => line("One more?"));
    const interview = await ready("Some words.", live);
    clock += 9 * MINUTE;
    await answer(interview);
    expect(live).not.toHaveBeenCalled();
    expect(interview.view().isClosing).toBe(true);
  });

  describe("the closing question", () => {
    async function closing(says: string, live: LiveInterviewer | null) {
      const interview = await ready(says, live);
      clock += 9 * MINUTE;
      interview.next();
      expect(interview.view().isClosing).toBe(true);
      await answer(interview);
      return interview;
    }

    test("a question gets a reply, and then the interview is over", async () => {
      const live = vi.fn(async () => line("The team is small. Thank you for coming."));
      const interview = await closing("How big is the team?", live);
      expect(live.mock.calls[0]).toMatchObject([{ kind: "closing" }, {}]);
      expect(interview.view()).toMatchObject({ over: true, kind: "farewell" });
      expect(interview.transcript().at(-1)).toMatchObject({
        who: "interviewer",
        text: "The team is small. Thank you for coming.",
      });
      const { durationMs } = interview.end();
      clock += MINUTE;
      interview.resume();
      expect(interview.end().durationMs).toBe(durationMs);
      expect(interview.view().paused).toBe(true);
    });

    test("no question, or a pass, ends the interview without asking a model", async () => {
      for (const says of ["No, thank you.", "Pass."]) {
        const live = vi.fn(async () => line("Unused."));
        const interview = await closing(says, live);
        expect(interview.view()).toMatchObject({ over: true, question: FAREWELL });
        expect(live).not.toHaveBeenCalled();
      }
    });

    test("without live AI, it says the question cannot be answered", async () => {
      const interview = await closing("How big is the team?", null);
      expect(interview.view()).toMatchObject({ over: true, question: NO_LIVE_REPLY });
    });
  });

  test("written answers fill a gap, or are marked as not spoken", async () => {
    const interview = room({ load: () => Promise.reject(new Error("no model")) }, 10);
    await interview.transcriber.load();
    interview.start();
    hear(interview, 1000, true);
    hear(interview, 700, false);
    interview.write("What I said aloud.");
    await settle();
    interview.write("Only written.");
    await settle();
    expect(interview.transcript().filter(({ who }) => who === "you")).toEqual([
      { atMs: expect.any(Number), who: "you", text: "What I said aloud." },
      { atMs: expect.any(Number), who: "you", text: "Only written.", typed: true },
    ]);
  });
});
