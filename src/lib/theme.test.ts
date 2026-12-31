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
        "floor-top",
        "floor-bottom",
      ].map((background) => [ink, background]),
    ),
    ["ink-muted", "bg-canvas"],
    ["ink-muted", "bg-surface"],
    ["ink-muted", "bg-inset"],
    ["accent-primary", "bg-canvas"],
    ["accent-primary", "bg-surface"],
    ["accent-primary", "accent-primary-soft"],
    ...["door-ink", "door-ink-secondary", "door-action", "door-action-hover"].flatMap((ink) => [
      [ink, "door-panel-top"],
      [ink, "door-panel-bottom"],
    ]),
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

  for (const [theme, tokens] of themes) {
    test.each(["photo-ink", "photo-ink-soft", "brass-label"])(
      `${theme}: %s on a photo label, even over a white photo`,
      (ink) => {
        const label = css.match(/--photo-label: rgba\((\d+), (\d+), (\d+), ([\d.]+)\);/);
        expect(contrast(tokens[ink], over(label!, "#ffffff"))).toBeGreaterThanOrEqual(4.5);
      },
    );
  }

  test("Dark Studio sets its own value for everything that depends on the theme", () => {
    const [light, own] = css
      .split('[data-theme="dark"]')
      .map((block) => [...block.matchAll(/^ {2}--([\w-]+):/gm)].map(([, name]) => name));
    const shared = /^(stage-charcoal|photo-label|font-\w+|ease-door)$/;
    expect(own.sort()).toEqual(light.filter((name) => !shared.test(name)).sort());
  });

  test("Dark Studio's doors keep the page's own colours and brass handles", () => {
    expect(dark["door-ink"]).toBe(dark["ink-primary"]);
    expect(dark["door-ink-secondary"]).toBe(dark["ink-secondary"]);
    expect(dark["door-action"]).toBe(dark["accent-primary"]);
    expect(dark["door-action-hover"]).toBe(dark["accent-primary-hover"]);
    expect(dark["hero-frame"]).toBe(dark["door-frame-border"]);
    expect(dark["floor-edge"]).toBe(dark["door-frame-border"]);
    expect(dark["brass-label"]).toBe("#e8cc92");
    expect(css.split('[data-theme="dark"]')[1]).toContain(
      "--door-handle: linear-gradient(180deg, #d8b878, #9c7a3c);",
    );
  });

  test("Daylight is a white page with no cream or beige away from the doors", () => {
    expect(daylight["bg-canvas"]).toBe("#ffffff");
    const neutral = Object.entries(daylight).filter(
      ([name]) => !/^(door|hero|status)-/.test(name),
    );
    for (const [name, hex] of neutral) {
      const red = parseInt(hex.slice(1, 3), 16);
      const blue = parseInt(hex.slice(5, 7), 16);
      expect(red - blue, name).toBeLessThanOrEqual(0);
    }
  });

  test("an opening Daylight door shows a doorway darker than its frame", () => {
    const [light, own] = css
      .split('[data-theme="dark"]')
      .map((block) => block.match(/--door-ajar: (.*);/)![1]);
    const stops = light.match(/#[0-9a-f]{6}/g)!;
    expect(stops.length).toBeGreaterThan(1);
    for (const stop of stops) {
      expect(luminance(stop)).toBeLessThan(luminance(daylight["door-frame-top"]));
    }
    expect(own).toBe("linear-gradient(90deg, #2e322e 0%, #6b5518 94%, #eab308 100%)");
  });

  describe("door text on the walnut", () => {
    const walnut = readFileSync(new URL("../styles/daylight.css", import.meta.url), "utf8");
    // The lightest pixel in styles/wood/panel-*.webp, found in panel-c.
    // Measure again if those pictures change.
    const lightestWood = "#916345";
    const tint = walnut.match(
      /\.door-panel::before \{[^}]*background: rgba\((\d+), (\d+), (\d+), ([\d.]+)\);/,
    )!;
    const inks = ["door-ink", "door-ink-secondary", "door-action", "door-action-hover"];

    test.each(inks)("%s on the tinted panel, over the lightest grain", (ink) => {
      expect(contrast(daylight[ink], over(tint, lightestWood))).toBeGreaterThanOrEqual(4.5);
    });

    test("the tint calms the grain without hiding it", () => {
      const strength = Number(tint[4]);
      expect(strength).toBeGreaterThan(0);
      expect(strength).toBeLessThanOrEqual(0.35);
    });

    test("only Daylight can load the wood", () => {
      // One block holds every rule, and it leaves Dark Studio out.
      const outermost = walnut.replace(/\/\*[\s\S]*?\*\//g, "").match(/^\S.*$/gm);
      expect(outermost).toEqual([':where(:root:not([data-theme="dark"])) {', "}"]);
    });
  });
});

function colours(block: string): Record<string, string> {
  return Object.fromEntries(
    [...block.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6});/g)].map(([, name, hex]) => [name, hex]),
  );
}

/** The colour seen when a see-through rgba() match lies over a solid one. */
function over(rgba: RegExpMatchArray, background: string): string {
  const [red, green, blue, alpha] = rgba.slice(1).map(Number);
  const mixed = [red, green, blue].map((value, index) => {
    const under = parseInt(background.slice(1 + index * 2, 3 + index * 2), 16);
    return Math.round(value * alpha + under * (1 - alpha));
  });
  return "#" + mixed.map((value) => value.toString(16).padStart(2, "0")).join("");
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
