import { describe, expect, test } from "vitest";
import { coachPrompt, readCoaching } from "./ai/coach";
import { hasEmotionWord, labelsTheUser } from "./ai/wording";
import { cleanCoaching } from "./coaching";
import { ruleCoaching } from "./rule-coaching";
import { newSession, type PracticeSession, type TranscriptLine } from "./sessions";

const you = (text: string): TranscriptLine => ({ atMs: 4000, who: "you", text });

function session(change: Partial<PracticeSession> = {}): PracticeSession {
  return {
    ...newSession(
      {
        retryOf: null,
        field: "Backend Engineering",
        interviewerId: "wanjiku-mwangi",
        difficulty: "Medium",
        limitMinutes: 10,
      },
      {
        startedAt: "2026-12-28T09:00:00.000Z",
        durationMs: 120_000,
        overrunMs: 0,
        audio: {
          speakingMs: 60_000,
          pauseCount: 4,
          pauseTotalMs: 6000,
          longestPauseMs: 2400,
          volumeLevel: 60,
          volumeRangeDb: 9,
          pitchHz: 150,
          pitchRangeSemitones: 4,
        },
        transcript: [
          { atMs: 0, who: "interviewer", text: "Tell me about your work." },
          you(`Um, I built the Daraja callback service. ${"word ".repeat(123)}`),
        ],
        recognized: true,
      },
      { selfRating: 60, reflection: null },
    ),
    ...change,
  };
}
const allText = ({ summary, strengths, fixes }: ReturnType<typeof ruleCoaching>) =>
  [summary, ...[...strengths, ...fixes].flatMap(({ title, text }) => [title, text])].join(" ");

describe("coaching by rules", () => {
  test("repeats the measurements as strengths when they meet the targets", () => {
    const { source, summary, strengths, fixes } = ruleCoaching(session());
    expect(source).toBe("rules");
    expect(summary).toContain("100 out of 100");
    expect(strengths.map(({ text }) => text)).toEqual([
      "You spoke at 130 words a minute, inside the 125–155 target.",
      "Your transcript has 1 filler, or 1 a minute.",
    ]);
    expect(fixes).toEqual([]);
  });

  test("the part that cost the most comes first", () => {
    const { audio } = session();
    const { summary, fixes } = ruleCoaching(
      session({
        overrunMs: 200_000,
        audio: { ...audio, pauseTotalMs: 20_000 },
        transcript: [you(`${"um ".repeat(12)}${"word ".repeat(118)}`)],
      }),
    );
    expect(fixes.map(({ title }) => title)).toEqual([
      "Use fewer filler words",
      "Finish inside the limit",
    ]);
    expect(fixes[0].text).toContain("“um” (12)");
    expect(summary).toContain("use fewer filler words");
  });

  test("passed questions are mentioned", () => {
    const { transcript } = session();
    const { fixes } = ruleCoaching(session({ transcript: [...transcript, you("Pass.")] }));
    expect(fixes[0].text).toContain("You passed on 1 question.");
  });

  test("without a transcript it uses only the sound, and says nothing about words", () => {
    const text = allText(ruleCoaching(session({ transcript: [you("")] })));
    expect(text).toContain("no Practice Estimate");
    expect(text).toContain("Pauses took 9%");
    expect(text).not.toMatch(/words a minute|filler/);
  });

  test("with no speech there is nothing to coach", () => {
    const { audio } = session();
    const quiet = { ...audio, speakingMs: 0, pauseCount: 0, pauseTotalMs: 0 };
    expect(ruleCoaching(session({ audio: quiet, transcript: [] }))).toMatchObject({
      strengths: [],
      summary: expect.stringContaining("No speech was measured"),
    });
  });

  test("a short sample is called rough, and no emotion is ever named", () => {
    const { audio } = session();
    for (const speakingMs of [5000, 60_000, 200_000]) {
      for (const pauseTotalMs of [0, 90_000]) {
        for (const overrunMs of [0, 90_000]) {
          const coaching = ruleCoaching(
            session({ overrunMs, audio: { ...audio, speakingMs, pauseTotalMs } }),
          );
          expect(hasEmotionWord(allText(coaching))).toBe(false);
          expect(coaching.summary.includes("rough")).toBe(speakingMs < 30_000);
          expect(cleanCoaching(structuredClone(coaching))).toEqual(coaching);
        }
      }
    }
  });
});

describe("the coaching prompt", () => {
  test("gives the final measurements and the transcript", () => {
    const { user } = coachPrompt(session());
    expect(user).toContain("Practice Estimate: 100 out of 100");
    expect(user).toContain("Speaking rate: 130 words a minute");
    expect(user).toContain("User: Um, I built the Daraja callback service.");
  });

  test("an incomplete transcript is not sent", () => {
    const { system, user } = coachPrompt(session({ transcript: [you("Half of it"), you("")] }));
    expect(user).not.toContain("Half of it");
    expect(user).toContain("Speaking rate and filler words: not available");
    expect(system).toContain("There is no usable transcript");
  });

  test("only without a usable transcript, the model must say word feedback is unavailable", () => {
    const missing =
      "state briefly that feedback on the words is unavailable because no usable transcript was captured";
    const without = coachPrompt(session({ transcript: [you("")] })).system;
    expect(without).toContain(`In the summary, ${missing}.`);
    expect(without).toContain("comment only on what was measured");
    expect(without).toContain("Never mention feelings");

    const complete = coachPrompt(session()).system;
    expect(complete).not.toContain(missing);
    expect(complete).toContain(
      "The transcript is automatic, so do not correct spelling or odd words.",
    );
  });
});

describe("reading the model's coaching", () => {
  const good = {
    summary: "Your Practice Estimate is 100 out of 100. Say the result of your work next.",
    strengths: [{ title: "Named the work", text: "You said you “built the Daraja callback service”." }],
    fixes: [{ title: "Add the result", text: "Say what changed after the service was live." }],
  };
  const read = (value: object) => readCoaching(JSON.stringify(value), session());

  test("valid coaching is kept, also inside a code block", () => {
    expect(read(good)).toEqual({ source: "ai", ...good });
    expect(readCoaching(`\`\`\`json\n${JSON.stringify(good)}\n\`\`\``, session())).not.toBeNull();
  });

  test.each([
    ["an invented number", "You used 14 fillers."],
    ["words never said", "You said “I led the whole team”."],
    ["an emotion", "You sounded confident."],
  ])("a point with %s is dropped", (_, text) => {
    const strengths = [{ title: "Point", text }, ...good.strengths];
    expect(read({ ...good, strengths })?.strengths).toEqual(good.strengths);
    expect(read({ ...good, strengths: strengths.slice(0, 1) })).toBeNull();
    expect(read({ ...good, summary: text })).toBeNull();
  });

  test("anything that is not the agreed shape is refused", () => {
    for (const answer of ["", "Sorry, no.", "{", "[]", '{"summary": 5}']) {
      expect(readCoaching(answer, session())).toBeNull();
    }
    expect(read({ ...good, fixes: "none" })).toBeNull();
  });
});

test("a spoken line may use such words, but not about the user", () => {
  expect(labelsTheUser("You sound a little nervous.")).toBe(true);
  expect(labelsTheUser("You're anxious about it.")).toBe(true);
  expect(labelsTheUser("What makes a customer nervous about mobile money?")).toBe(false);
});
