import { describe, expect, test } from "vitest";
import { changedWords, findFillers, measureWords } from "./words";

const fillersIn = (text: string) => findFillers(text).map(({ filler }) => filler);

describe("filler words", () => {
  test("finds sounds and filler phrases, in any case", () => {
    expect(fillersIn("Um, I was, you know, basically done. Uh, actually yes.")).toEqual([
      "um",
      "you know",
      "basically",
      "uh",
      "actually",
    ]);
  });

  test("ordinary uses of the same words are not counted", () => {
    expect(fillersIn("I like payments. It looks like rain. Do you know the answer?")).toEqual([]);
    expect(fillersIn("This kind of work. What do you mean, that is what I mean.")).toEqual([]);
    expect(fillersIn("The umbrella and the ermine")).toEqual([]);
  });

  test("a filler 'like' is counted", () => {
    expect(fillersIn("It was, like, ten callbacks")).toEqual(["like"]);
  });
});

describe("word measures", () => {
  test("speaking rate is words divided by speaking minutes", () => {
    const measures = measureWords(["one two three four", "five six"], 3000);
    expect(measures).toMatchObject({ wordCount: 6, wordsPerMinute: 120, fillerCount: 0 });
  });

  test("counts M-Pesa, don't, and 2.4 as one word each", () => {
    expect(measureWords(["M-Pesa don’t 2.4"], 60_000)?.wordCount).toBe(3);
  });

  test("reports fillers, different words, and the words used most", () => {
    const measures = measureWords(["Um, payments need care. Um, payments matter."], 30_000);
    expect(measures).toMatchObject({
      fillerCount: 2,
      fillersPerMinute: 4,
      fillers: [{ filler: "um", count: 2 }],
      distinctWords: 5,
      topWords: [{ word: "payments", count: 2 }],
    });
  });

  test("nothing is scored without words, and no rate without speaking time", () => {
    expect(measureWords([], 60_000)).toBeNull();
    expect(measureWords(["", " … "], 60_000)).toBeNull();
    expect(measureWords(["typed later"], 0)).toMatchObject({
      wordCount: 2,
      wordsPerMinute: null,
      fillersPerMinute: null,
    });
  });
});

describe("changed words", () => {
  test("shows a replaced word", () => {
    expect(changedWords("so a late garage callback", "so a late Daraja callback")).toEqual([
      { from: "garage", to: "Daraja" },
    ]);
  });

  test("shows added and removed words separately", () => {
    expect(changedWords("I built it", "Um I built")).toEqual([
      { from: "", to: "Um" },
      { from: "it", to: "" },
    ]);
  });

  test("shows nothing when nothing changed", () => {
    expect(changedWords("the same", "the same")).toEqual([]);
  });
});
