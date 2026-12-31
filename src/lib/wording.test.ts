import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { expect, test } from "vitest";
import { LATER_FEATURES, notBuiltYet, ROOM_COMING_SOON } from "./later";
import { BOARD_ROLES, DIRECTORS, FOURTH_PANELLIST, PANELS } from "./rooms";

const SRC = fileURLToPath(new URL("..", import.meta.url));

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
  // The search really does reach the app's text.
  expect(textMatching(/./).length).toBeGreaterThan(500);
  expect(textMatching(INTERNAL)).toEqual([]);
});

test("no text offers export or delete as if it already works", () => {
  const claim = /\b(export|delete)\b[^.]*\bany ?time\b/i;
  expect(claim.test("export or delete your data any time.")).toBe(true);
  expect(textMatching(claim)).toEqual([]);
});

test("the landing page and the interview do not claim the camera is analysed", () => {
  for (const file of ["app/page.tsx", "components/setup/interview-setup.tsx"]) {
    const text = textIn(join(SRC, file)).join(" ");
    expect(text).not.toMatch(/face framing|mediapipe|eye line|posture/i);
  }
});

test("the top bar shows no streak until streaks are real", () => {
  const bar = textIn(join(SRC, "components/top-bar.tsx")).join(" ");
  expect(bar).not.toMatch(/streak/i);
});

test("rooms that are not built do not promise a next step", () => {
  const intros = [...Object.values(PANELS), ...Object.values(BOARD_ROLES)].map((r) => r.intro);
  expect(intros.length).toBeGreaterThan(3);
  for (const intro of intros) expect(intro).not.toMatch(/\bnext:|camera check/i);
  expect(ROOM_COMING_SOON).toMatch(/coming soon/);
  for (const room of ["panel", "presentation", "boardroom"]) {
    const source = readFileSync(join(SRC, `components/setup/${room}-setup.tsx`), "utf8");
    expect(source).toContain("{ROOM_COMING_SOON}");
  }
});

/** Text anywhere in the app that matches, with line breaks read as spaces. */
function textMatching(pattern: RegExp): string[] {
  return readdirSync(SRC, { recursive: true, encoding: "utf8" })
    .filter((file) => /\.tsx?$/.test(file) && !/\.test\.tsx?$/.test(file))
    .flatMap((file) =>
      textIn(join(SRC, file))
        .map((text) => text.replace(/\s+/g, " ").trim())
        .filter((text) => pattern.test(text))
        .map((text) => `${file}: ${text}`),
    );
}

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
