import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, test } from "vitest";
import { DEFAULT_THEME, otherTheme, parseTheme, THEME_KEY, THEME_SCRIPT } from "./theme";

test("anything but a saved dark theme means Daylight", () => {
  expect(DEFAULT_THEME).toBe("daylight");
  expect(parseTheme("dark")).toBe("dark");
  for (const value of ["daylight", "DARK", "", null, undefined]) {
    expect(parseTheme(value)).toBe("daylight");
  }
});

test("the toggle switches between the two themes", () => {
  expect(otherTheme("daylight")).toBe("dark");
  expect(otherTheme("dark")).toBe("daylight");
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
  const [daylight, dark] = css.split('[data-theme="dark"]').map(colours);
  // As in the browser, Dark Studio keeps the colours it does not change.
  const themes = [
    ["Daylight", daylight],
    ["Dark Studio", { ...daylight, ...dark }],
  ] as const;

  const surfaces = ["bg-canvas", "bg-surface", "bg-inset"];
  const pairs = [
    ...["ink-primary", "ink-secondary"].flatMap((ink) =>
      [
        ...surfaces,
        "accent-primary-soft",
        "accent-brass-soft",
        "measured-bg",
        "hall",
        "door-panel-top",
        "door-panel-bottom",
        "floor-top",
        "floor-bottom",
      ].map((background) => [ink, background]),
    ),
    ["ink-muted", "bg-canvas"],
    ["ink-muted", "bg-surface"],
    ["accent-primary", "bg-canvas"],
    ["accent-primary", "bg-surface"],
    ["accent-primary", "accent-primary-soft"],
    ["accent-primary", "door-panel-top"],
    ["accent-primary", "door-panel-bottom"],
    ["accent-primary-hover", "door-panel-bottom"],
    ["on-accent", "accent-primary"],
    ["on-accent", "accent-primary-hover"],
    ["info-ink", "accent-primary-soft"],
    ["accent-brass", "bg-surface"],
    ["accent-brass", "accent-brass-soft"],
    ["on-brass", "accent-brass"],
    ["positive-ink", "status-positive-soft"],
    ["status-positive", "status-positive-soft"],
    ["status-danger", "bg-surface"],
    ["status-danger", "status-danger-soft"],
    ["measured-ink", "measured-bg"],
    ["measured-ink", "bg-canvas"],
    ["ai-ink", "ai-bg"],
    ["ai-ink", "bg-canvas"],
    ["photo-ink", "stage-charcoal"],
    ["brass-label", "stage-charcoal"],
  ];

  for (const [theme, tokens] of themes) {
    test.each(pairs)(`${theme}: %s on %s`, (ink, background) => {
      expect(contrast(tokens[ink], tokens[background])).toBeGreaterThanOrEqual(4.5);
    });

    test.each(["bg-canvas", "bg-surface"])(`${theme}: field edges reach 3:1 on %s`, (surface) => {
      expect(contrast(tokens["border-control"], tokens[surface])).toBeGreaterThanOrEqual(3);
    });
  }

  test.each(["photo-ink", "photo-ink-soft", "brass-label"])(
    "%s on a photo label, even over a white photo",
    (ink) => {
      const label = css.match(/--photo-label: rgba\((\d+), (\d+), (\d+), ([\d.]+)\);/);
      const [red, green, blue, alpha] = label!.slice(1).map(Number);
      const overWhite = [red, green, blue]
        .map((value) => Math.round(value * alpha + 255 * (1 - alpha)))
        .map((value) => value.toString(16).padStart(2, "0"))
        .join("");
      expect(contrast(daylight[ink], `#${overWhite}`)).toBeGreaterThanOrEqual(4.5);
    },
  );

  test("Dark Studio sets its own value for every colour that depends on the theme", () => {
    const shared = ["stage-charcoal", "photo-ink", "photo-ink-soft", "brass-label"];
    const themed = Object.keys(daylight).filter((name) => !shared.includes(name));
    expect(Object.keys(dark).sort()).toEqual(themed.sort());
  });
});

function colours(block: string): Record<string, string> {
  return Object.fromEntries(
    [...block.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6});/g)].map(([, name, hex]) => [name, hex]),
  );
}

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
