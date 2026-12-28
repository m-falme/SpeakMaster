/** Everything measured from the transcript. Correcting the text changes these. */
export type WordMeasures = {
  wordCount: number;
  wordsPerMinute: number | null;
  fillerCount: number;
  fillersPerMinute: number | null;
  /** Each filler and how often it was used, most used first. */
  fillers: { filler: string; count: number }[];
  distinctWords: number;
  /** The words used most, leaving out everyday joining words. */
  topWords: { word: string; count: number }[];
};

const WORD = /[\p{L}\p{N}]+(?:[’'.\-][\p{L}\p{N}]+)*/gu;

const SOUNDS = ["um", "umm", "uh", "uhm", "er", "erm", "ah", "hmm", "mm"];
const FILLER = new RegExp(
  `(?<![\\p{L}\\p{N}’'-])(?:${SOUNDS.join("|")}|you know|i mean|sort of|kind of|actually|basically|like)(?![\\p{L}\\p{N}’'-])`,
  "giu",
);

/** "I like", "looks like", and "do you know" are ordinary uses, not fillers. */
const ORDINARY: Record<string, RegExp> = {
  like: /(?:^|[^\p{L}])(?:i|you|we|they|who|would|d|to|really|also|don['’]?t|didn['’]?t|not|look|looks|looked|feel|feels|felt|sound|sounds|seem|seems|things?|something|anything|nothing|stuff|people|tools?|more|just|much|is|be)\s+$/iu,
  "you know": /(?:^|[^\p{L}])(?:do|did|if|what|that|as|how|when|because|once|before)\s+$/iu,
  "i mean": /(?:^|[^\p{L}])(?:what|do|did|that)\s+$/iu,
  "sort of": /(?:^|[^\p{L}])(?:a|the|this|that|what|some|any|same)\s+$/iu,
  "kind of": /(?:^|[^\p{L}])(?:a|the|this|that|what|some|any|same|every)\s+$/iu,
};

const EVERYDAY = new Set(
  `a about after all also am an and any are as at be because been before being but by can could did
  do does doing for from get got had has have he her him his how i if in into is it its just me more
  my no not of on or our out over she so some that the their them then there these they this those
  to too up us very was we were what when where which while who why will with would you your
  i'm i've i'd i'll it's that's don't didn't we're they're there's you're`.split(/\s+/),
);

export type FillerMatch = { start: number; end: number; filler: string };

export function findFillers(text: string): FillerMatch[] {
  const found: FillerMatch[] = [];
  for (const match of text.matchAll(FILLER)) {
    const filler = match[0].toLowerCase();
    const before = text.slice(Math.max(0, match.index - 24), match.index);
    if (ORDINARY[filler]?.test(before)) continue;
    found.push({ start: match.index, end: match.index + match[0].length, filler });
  }
  return found;
}

export function wordsIn(text: string): string[] {
  return text.match(WORD) ?? [];
}

/** Null when there are no words, so an empty transcript is never scored. */
export function measureWords(texts: readonly string[], speakingMs: number): WordMeasures | null {
  const words = texts.flatMap(wordsIn).map((word) => word.toLowerCase().replaceAll("’", "'"));
  if (words.length === 0) return null;

  const fillers = tally(texts.flatMap((text) => findFillers(text).map(({ filler }) => filler)));
  const fillerCount = fillers.reduce((sum, [, count]) => sum + count, 0);
  const minutes = speakingMs / 60_000;
  const rate = (count: number) => (minutes > 0 ? count / minutes : null);
  const wordsPerMinute = rate(words.length);
  const fillersPerMinute = rate(fillerCount);
  const fillerWords = new Set(fillers.flatMap(([filler]) => filler.split(" ")));

  return {
    wordCount: words.length,
    wordsPerMinute: wordsPerMinute === null ? null : Math.round(wordsPerMinute),
    fillerCount,
    fillersPerMinute:
      fillersPerMinute === null ? null : Math.round(fillersPerMinute * 10) / 10,
    fillers: fillers.map(([filler, count]) => ({ filler, count })),
    distinctWords: new Set(words).size,
    topWords: tally(
      words.filter((word) => word.length > 2 && !EVERYDAY.has(word) && !fillerWords.has(word)),
    )
      .filter(([, count]) => count > 1)
      .slice(0, 6)
      .map(([word, count]) => ({ word, count })),
  };
}

function tally(items: readonly string[]): [string, number][] {
  const counts = new Map<string, number>();
  for (const item of items) counts.set(item, (counts.get(item) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

export type Change = { from: string; to: string };

/** The words that differ between two versions of a line, in order. */
export function changedWords(before: string, after: string): Change[] {
  const a = before.split(/\s+/).filter(Boolean);
  const b = after.split(/\s+/).filter(Boolean);
  // Length of the longest shared run of words from each pair of positions.
  const shared = Array.from({ length: a.length + 1 }, () => new Uint16Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i -= 1) {
    for (let j = b.length - 1; j >= 0; j -= 1) {
      shared[i][j] =
        a[i] === b[j] ? shared[i + 1][j + 1] + 1 : Math.max(shared[i + 1][j], shared[i][j + 1]);
    }
  }

  const changes: Change[] = [];
  let from: string[] = [];
  let to: string[] = [];
  const close = () => {
    if (from.length || to.length) changes.push({ from: from.join(" "), to: to.join(" ") });
    from = [];
    to = [];
  };
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      close();
      i += 1;
      j += 1;
    } else if (j >= b.length || (i < a.length && shared[i + 1][j] >= shared[i][j + 1])) {
      from.push(a[i++]);
    } else {
      to.push(b[j++]);
    }
  }
  close();
  return changes;
}
