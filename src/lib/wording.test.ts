import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { expect, test } from "vitest";
import { LATER_FEATURES, notBuiltYet } from "./later";
import { DIRECTORS, FOURTH_PANELLIST, PANELS } from "./rooms";

/** The project plan's name for a stage of work. Users should never see it. */
const INTERNAL = /\bslices?\b/i;

test("parts that are coming soon say so in plain words", () => {
  expect(notBuiltYet("voicePreview")).toBe(
    "Voice previews are coming soon, but not available yet.",
  );
  for (const feature of LATER_FEATURES) {
    expect(notBuiltYet(feature)).toMatch(/ coming soon, but not available yet\.$/);
    expect(notBuiltYet(feature)).not.toMatch(INTERNAL);
  }
});

test("the seats in every room describe a person, not the project plan", () => {
  const seats = [FOURTH_PANELLIST, ...DIRECTORS, ...Object.values(PANELS).flatMap((p) => p.members)];
  for (const { name, role, tag, about } of seats) {
    expect([name, role, tag, about].join(" ")).not.toMatch(INTERNAL);
  }
});

test("no text in the app uses the project plan's wording", () => {
  const src = fileURLToPath(new URL("..", import.meta.url));
  const files = readdirSync(src, { recursive: true, encoding: "utf8" }).filter(
    (file) => /\.tsx?$/.test(file) && !/\.test\.tsx?$/.test(file),
  );
  expect(files.length).toBeGreaterThan(50);

  const found = files.flatMap((file) =>
    textIn(join(src, file))
      .filter((text) => INTERNAL.test(text))
      .map((text) => `${file}: ${text.trim()}`),
  );
  expect(found).toEqual([]);
});

/** Every string and piece of page text, without comments or method names. */
function textIn(path: string): string[] {
  const file = ts.createSourceFile(path, readFileSync(path, "utf8"), ts.ScriptTarget.Latest);
  const texts: string[] = [];
  const visit = (node: ts.Node) => {
    if (ts.isStringLiteralLike(node) || ts.isTemplateLiteralToken(node) || ts.isJsxText(node)) {
      texts.push(node.text);
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
  return texts;
}
