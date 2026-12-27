import { describe, expect, test } from "vitest";
import {
  areas,
  branches,
  choiceFromProfile,
  fieldOptions,
  fieldSummary,
  pathForArea,
  pathParts,
} from "./fields";

const fallback = {
  area: "Software Engineering",
  branch: "Backend Engineering",
  specialism: "",
};

test("every area opens on one of its own branches", () => {
  for (const area of areas()) {
    expect(branches(area)).toContain(pathForArea(area).branch);
  }
});

test("the summary uses the most specific answer", () => {
  expect(fieldSummary({ mode: "browse", path: fallback })).toBe("Backend Engineering");
  expect(
    fieldSummary({
      mode: "browse",
      path: { area: "Business", branch: "Finance", specialism: "Mobile Money" },
    }),
  ).toBe("Mobile Money");
  expect(fieldSummary({ mode: "type", path: fallback, text: "  Nursing " })).toBe("Nursing");
  expect(fieldSummary({ mode: "type", path: fallback, text: "   " })).toBe("");
});

describe("a field saved at onboarding", () => {
  test("round-trips for every listed option", () => {
    for (const option of fieldOptions()) {
      const choice = choiceFromProfile(option, fallback);
      expect(choice.mode).toBe("browse");
      expect(pathParts(choice.path).join(" → ")).toBe(option);
    }
  });

  test("becomes typed text when it is not on the list", () => {
    expect(choiceFromProfile("Nursing", fallback)).toEqual({
      mode: "type",
      path: fallback,
      text: "Nursing",
    });
  });

  test("falls back to the signed-off default when empty", () => {
    expect(choiceFromProfile(null, fallback)).toEqual({ mode: "browse", path: fallback });
  });
});
