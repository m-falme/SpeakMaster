/** One point, such as "Fewer fillers" and the sentence that explains it. */
export type CoachingPoint = { title: string; text: string };

export type Coaching = {
  /** Who wrote it: an AI model, or the rules below. The report says which. */
  source: "ai" | "rules";
  summary: string;
  strengths: CoachingPoint[];
  fixes: CoachingPoint[];
};

export const MAX_SUMMARY = 700;
export const MAX_TITLE = 70;
export const MAX_POINT = 400;
/** The signed-off report shows two of each. */
export const POINTS = 2;

/** Checks coaching read from the database. Anything unexpected is ignored. */
export function cleanCoaching(input: unknown): Coaching | null {
  if (typeof input !== "object" || input === null) return null;
  const { source, summary, strengths, fixes } = input as Record<string, unknown>;
  if ((source !== "ai" && source !== "rules") || !isText(summary, MAX_SUMMARY)) return null;
  const good = cleanPoints(strengths);
  const next = cleanPoints(fixes);
  return good && next && { source, summary, strengths: good, fixes: next };
}

export function cleanPoints(input: unknown): CoachingPoint[] | null {
  if (!Array.isArray(input)) return null;
  const points: CoachingPoint[] = [];
  for (const item of input.slice(0, 6) as ({ title?: unknown; text?: unknown } | null)[]) {
    const title = item?.title;
    const text = item?.text;
    if (!isText(title, MAX_TITLE) || !isText(text, MAX_POINT)) return null;
    points.push({ title: title.trim(), text: text.trim() });
  }
  return points;
}

export const isText = (value: unknown, max: number): value is string =>
  typeof value === "string" && value.trim() !== "" && value.length <= max;
