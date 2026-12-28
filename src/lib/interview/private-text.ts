/**
 * The CV and job description are never saved to the account, but a live line
 * may be written with them in view. These rules find a line that carries some
 * of that text, so the saved transcript can leave it out.
 */
const WORD = /[\p{L}\p{N}][\p{L}\p{N}’'.+#-]*/gu;

const wordsOf = (text: string): string[] =>
  (text.match(WORD) ?? []).map((word) => word.toLowerCase().replace(/[.’'-]+$/, ""));

const RUN = 3;

function runsOf(words: readonly string[]): Set<string> {
  const runs = new Set<string>();
  for (let at = 0; at + RUN <= words.length; at += 1) {
    const run = words.slice(at, at + RUN);
    // "one of the" is ordinary English, not somebody's CV.
    if (run.filter((word) => word.length > 3).length >= 2) runs.add(run.join(" "));
  }
  return runs;
}

/** A name or a figure stands out even on its own. */
function standouts(line: string): string[] {
  return [...line.matchAll(WORD)]
    .filter(({ 0: word, index }) => {
      if (/\p{N}/u.test(word)) return true;
      const startsSentence = /(?:^|[.!?:]\s*)[“"'‘]*$/.test(line.slice(0, index));
      return !startsSentence && word.length > 1 && /^\p{Lu}/u.test(word);
    })
    .flatMap(({ 0: word }) => wordsOf(word));
}

/** True when `line` uses wording from `source` that is not in `known`. */
export function borrowsFrom(line: string, source: string, known: string): boolean {
  const sourceWords = wordsOf(source);
  const knownWords = wordsOf(known);

  const sourceRuns = runsOf(sourceWords);
  const knownRuns = runsOf(knownWords);
  for (const run of runsOf(wordsOf(line))) {
    if (sourceRuns.has(run) && !knownRuns.has(run)) return true;
  }
  const inSource = new Set(sourceWords);
  const inKnown = new Set(knownWords);
  return standouts(line).some((word) => inSource.has(word) && !inKnown.has(word));
}
