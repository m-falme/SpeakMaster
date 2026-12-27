import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, test } from "vitest";
import { otherTheme, parseTheme, THEME_KEY, THEME_SCRIPT } from "./theme";

test("anything but a saved dark theme means Daylight", () => {
  expect(parseTheme("dark")).toBe("dark");
  for (const value of ["daylight", "DARK", "", null, undefined]) {
    expect(parseTheme(value)).toBe("daylight");
  }
  expect(otherTheme("dark")).toBe("daylight");
  expect(otherTheme("daylight")).toBe("dark");
});

describe("the script that runs before the first paint", () => {
  function run(getItem: (key: string) => string | null) {
    const attributes: Record<string, string> = {};
    const setAttribute = (name: string, value: string) => (attributes[name] = value);
    runInNewContext(THEME_SCRIPT, {
      localStorage: { getItem },
      document: { documentElement: { setAttribute } },
    });
    return attributes;
  }

  test("applies a saved dark theme", () => {
    expect(run((key) => (key === THEME_KEY ? "dark" : null))).toEqual({ "data-theme": "dark" });
  });

  test("leaves Daylight alone, and survives blocked storage", () => {
    expect(run(() => null)).toEqual({});
    expect(
      run(() => {
        throw new Error("blocked");
      }),
    ).toEqual({});
  });
});

/** Text must reach WCAG AA (4.5:1) on every surface it is used on. */
describe("colour contrast", () => {
  const css = readFileSync(new URL("../styles/tokens.css", import.meta.url), "utf8");
  const [light, dark] = css.split('[data-theme="dark"]');
  const colours = (block: string) =>
    Object.fromEntries(
      [...block.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6});/g)].map(([, name, hex]) => [name, hex]),
    );

  const surfaces = ["bg-canvas", "bg-surface", "bg-inset"];
  const pairs = [
    ...["ink-primary", "ink-secondary"].flatMap((ink) => surfaces.map((bg) => [ink, bg])),
    ["ink-muted", "bg-canvas"],
    ["ink-muted", "bg-surface"],
    ["accent-primary", "bg-canvas"],
    ["accent-primary", "bg-surface"],
    ["accent-primary", "accent-primary-soft"],
    ["on-accent", "accent-primary"],
    ["on-accent", "accent-primary-hover"],
    ["info-ink", "accent-primary-soft"],
    ["accent-brass", "bg-surface"],
    ["accent-brass", "accent-brass-soft"],
    ["on-brass", "accent-brass"],
    ["positive-ink", "status-positive-soft"],
    ["status-danger", "bg-surface"],
    ["status-danger", "status-danger-soft"],
    ["measured-ink", "measured-bg"],
    ["ai-ink", "ai-bg"],
  ];

  for (const [theme, tokens] of [
    ["Daylight", colours(light)],
    ["Dark Studio", colours(dark)],
  ] as const) {
    test.each(pairs)(`${theme}: %s on %s`, (ink, background) => {
      expect(contrast(tokens[ink], tokens[background])).toBeGreaterThanOrEqual(4.5);
    });
  }
});

function contrast(a: string, b: string): number {
  const [dark, light] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (light + 0.05) / (dark + 0.05);
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((start) => {
    const channel = parseInt(hex.slice(start, start + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
