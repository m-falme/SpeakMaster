/**
 * The field and topic values that appear on the signed-off screens. Anything
 * else is typed freely, so no list has been made up.
 */
export const FIELD_TREE: Record<string, Record<string, readonly string[]>> = {
  "Software Engineering": {
    "Backend Engineering": [],
    "FinTech & Payments": ["M-Pesa / Chama APIs"],
  },
  Computing: { "Software Engineering": ["Final-Year Project"] },
  Business: {
    Finance: ["Mobile Money"],
    "Public Partnerships": ["Youth Skills"],
  },
  "Social Sciences": { Leadership: ["Youth & Community Service"] },
};

export type FieldPath = { area: string; branch: string; specialism: string };

export type FieldChoice =
  | { mode: "browse"; path: FieldPath }
  | { mode: "type"; path: FieldPath; text: string };

const ARROW = " → ";

export const areas = (): string[] => Object.keys(FIELD_TREE);

export const branches = (area: string): string[] => Object.keys(FIELD_TREE[area] ?? {});

export const specialisms = (area: string, branch: string): readonly string[] =>
  FIELD_TREE[area]?.[branch] ?? [];

/** Every "area → branch" pair, used by the single onboarding field. */
export const fieldOptions = (): string[] =>
  areas().flatMap((area) => branches(area).map((branch) => area + ARROW + branch));

/** Picking a new area resets the levels under it to the first real option. */
export function pathForArea(area: string): FieldPath {
  return { area, branch: branches(area)[0] ?? "", specialism: "" };
}

/** The chosen levels, from the widest to the most specific. */
export function pathParts({ area, branch, specialism }: FieldPath): string[] {
  return [area, branch, specialism].filter(Boolean);
}

/** The most specific part, shown in the "Ready to check" bar. */
export function fieldSummary(choice: FieldChoice): string {
  if (choice.mode === "type") return choice.text.trim();
  return choice.path.specialism || choice.path.branch || choice.path.area;
}

/** Every chosen level as one line, or the typed text. */
export function fieldPath(choice: FieldChoice): string {
  return choice.mode === "type" ? choice.text.trim() : pathParts(choice.path).join(ARROW);
}

/** Turns a saved profile field back into a choice for a setup screen. */
export function choiceFromProfile(
  saved: string | null | undefined,
  fallback: FieldPath,
): FieldChoice {
  const text = saved?.trim();
  if (!text) return { mode: "browse", path: fallback };

  const [area = "", branch = "", specialism = "", ...rest] = text.split(ARROW);
  const known =
    rest.length === 0 &&
    branches(area).includes(branch) &&
    (specialism === "" || specialisms(area, branch).includes(specialism));

  return known
    ? { mode: "browse", path: { area, branch, specialism } }
    : { mode: "type", path: fallback, text };
}
