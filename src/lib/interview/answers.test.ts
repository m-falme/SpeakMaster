import { expect, test } from "vitest";
import { hasNoQuestion, isPass } from "./answers";
import { borrowsFrom } from "./private-text";
import { withoutContacts } from "./questions";

test.each([
  "pass",
  "Pass.",
  "Um, pass",
  "I'll pass.",
  "I will pass on this one, please.",
  "Can I pass?",
  "Pass on that question",
  "I don't know that one. Pass.",
])("“%s” is a pass", (answer) => expect(isPass(answer)).toBe(true));

test.each([
  "",
  "I pass tests before I merge.",
  "We pass the receipt number to Daraja.",
  "The pass rate was good.",
  "They let me pass the exam",
])("“%s” is an answer", (answer) => expect(isPass(answer)).toBe(false));

test.each(["No.", "No, thank you.", "Not really, thanks", "I don't have any questions.", "Um, nothing from me"])(
  "“%s” asks nothing",
  (answer) => expect(hasNoQuestion(answer)).toBe(true),
);

test.each(["No, but how big is the team?", "What does a normal day look like", "Not yet, tell me about the team"])(
  "“%s” asks something",
  (answer) => expect(hasNoQuestion(answer)).toBe(false),
);

const CV = "Built a payments API at Twiga Foods that handles M-Pesa callbacks in 2023.";

test.each([
  ["a copied phrase", "How did you handle the payments API that handles callbacks?", true],
  ["a name", "What did you learn at Twiga?", true],
  ["a year", "What changed after 2023?", true],
  ["ordinary words", "What was the hardest part of that work?", false],
])("%s in a line: private is %s", (_, line, expected) => {
  expect(borrowsFrom(line, CV, "")).toBe(expected);
});

test("wording the user already said aloud is not private", () => {
  expect(borrowsFrom("What did you learn at Twiga?", CV, "I worked at Twiga.")).toBe(false);
});

test("contact details are taken out, and dates stay", () => {
  const text = "Ana, ana@example.com, +254 700 000 000, https://ana.example\nTwiga, 2019 - 2023";
  const cleaned = withoutContacts(text);
  expect(cleaned).not.toMatch(/@|254|https/);
  expect(cleaned).toContain("Twiga, 2019 - 2023");
});
