export type SeatRules = {
  min: number;
  max: number;
  /** How many seats are filled when the setup opens. */
  initial?: number;
  /** The chair opens the session, so that seat always stays filled. */
  chairId?: string;
};

export type SeatChange = { selected: string[]; refused?: "chair" | "min" | "max" };

/** Adds or removes one person while keeping the room within its seat limits. */
export function toggleSeat(
  selected: readonly string[],
  id: string,
  { min, max, chairId }: SeatRules,
): SeatChange {
  if (selected.includes(id)) {
    if (id === chairId) return { selected: [...selected], refused: "chair" };
    if (selected.length <= min) return { selected: [...selected], refused: "min" };
    return { selected: selected.filter((other) => other !== id) };
  }
  if (selected.length >= max) return { selected: [...selected], refused: "max" };
  return { selected: [...selected, id] };
}

/**
 * Seats exactly `count` people, keeping the current choices where possible,
 * then filling from `everyone` in order. The chair is always kept.
 */
export function resizeSeats(
  selected: readonly string[],
  count: number,
  everyone: readonly string[],
  chairId?: string,
): string[] {
  const preferred = [
    ...(chairId ? [chairId] : []),
    ...everyone.filter((id) => selected.includes(id)),
    ...everyone,
  ];
  const kept = new Set([...new Set(preferred)].slice(0, count));
  return everyone.filter((id) => kept.has(id));
}
