import { describe, expect, test } from "vitest";
import { fieldPath, FIELD_TREE, specialisms } from "@/lib/fields";
import { DIFFICULTIES } from "@/lib/rooms";
import { CLOSING_QUESTION, prepareQuestions, quotableLines } from "./questions";

const CV = `Ana Example
ana@example.com | +254 700 000 000 | https://example.com/ana
EXPERIENCE
• Built a payments API that handles M-Pesa callbacks for chamas.
- Led a team of four students on a final-year project
Skills: Java`;
const JOB = "We need someone who can maintain and test our payment services every day.";

const base = {
  field: "Backend Engineering",
  fieldPath: "Software Engineering → Backend Engineering",
  difficulty: "Medium" as const,
  greeting: "Good morning",
};

test("starts with a greeting and the field, and ends with the closing question", () => {
  const questions = prepareQuestions(base).map(({ text }) => text);
  expect(questions[0]).toMatch(/^Good morning, and welcome\..*Backend Engineering\.$/);
  expect(questions.at(-1)).toBe(CLOSING_QUESTION);
  expect(questions.filter((text) => text === CLOSING_QUESTION)).toHaveLength(1);
});

test("every field and difficulty has enough different questions, with no blanks left", () => {
  const paths = Object.entries(FIELD_TREE).flatMap(([area, branches]) =>
    Object.keys(branches).flatMap((branch) =>
      ["", ...specialisms(area, branch)].map((specialism) =>
        fieldPath({ mode: "browse", path: { area, branch, specialism } }),
      ),
    ),
  );
  for (const path of [...paths, "Nursing"]) {
    for (const difficulty of DIFFICULTIES) {
      const questions = prepareQuestions({ ...base, field: path, fieldPath: path, difficulty });
      const texts = questions.map(({ text }) => text);
      expect(new Set(texts).size).toBe(texts.length);
      expect(texts.length).toBeGreaterThanOrEqual(8);
      expect(texts.join()).not.toMatch(/[{}]|undefined/);
    }
  }
});

test("the field and the difficulty change the questions", () => {
  const ask = (change: object) =>
    prepareQuestions({ ...base, ...change })
      .map(({ text }) => text)
      .join();
  expect(ask({ difficulty: "Hard" })).not.toBe(ask({}));
  expect(ask({ fieldPath: "Business → Finance" })).toContain("different totals");
  expect(ask({})).not.toContain("different totals");
});

describe("CV and job description", () => {
  const questions = prepareQuestions({ ...base, cv: CV, jobDescription: JOB });
  const asked = questions.map(({ text }) => text).join("\n");
  const saved = questions.map(({ text, savedText }) => savedText ?? text).join("\n");

  test("questions quote the user's own lines", () => {
    expect(asked).toContain("“Built a payments API that handles M-Pesa callbacks for chamas”");
    expect(asked).toContain("maintain and test our payment services");
  });

  test("the text to be saved contains none of either document", () => {
    for (const line of [...quotableLines(CV), ...quotableLines(JOB)]) {
      expect(saved).not.toContain(line);
    }
  });

  test("contact details and headings are never picked", () => {
    expect(quotableLines(CV)).toEqual([
      "Built a payments API that handles M-Pesa callbacks for chamas",
      "Led a team of four students on a final-year project",
    ]);
    expect(quotableLines("Worked at Example, call me on 0712 345 678 any time")).toEqual([]);
    expect(quotableLines(null)).toEqual([]);
  });
});
