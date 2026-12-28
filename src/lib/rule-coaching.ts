import { POINTS, type Coaching, type CoachingPoint } from "./coaching";
import { isPass } from "./interview/answers";
import {
  ESTIMATE_WEIGHTS,
  estimateParts,
  practiceEstimate,
  type EstimateParts,
} from "./practice-estimate";
import { clockTime, shortTime, wordMeasuresOf, type PracticeSession } from "./sessions";

/** Share of the answer time spent in pauses, as a whole percentage. */
export function pausePercent({ audio }: PracticeSession): number {
  const answerMs = audio.speakingMs + audio.pauseTotalMs;
  return answerMs > 0 ? Math.round((100 * audio.pauseTotalMs) / answerMs) : 0;
}

/** Answers where the user chose to pass. */
export const passedCount = ({ transcript }: PracticeSession): number =>
  transcript.filter(({ who, text }) => who === "you" && isPass(text)).length;

/** A part scoring this much is a strength. Below it, there is something to fix. */
const GOOD = 80;
/** Rates measured from less speech than this move a lot with every word. */
const SHORT_MS = 30_000;

type PartName = keyof EstimateParts;

/**
 * Coaching worked out from the measurements alone, for when no AI model can be
 * reached. It only repeats what was measured, and says what to try next.
 */
export function ruleCoaching(session: PracticeSession): Coaching {
  const { audio } = session;
  if (audio.speakingMs === 0) {
    return {
      source: "rules",
      summary: "No speech was measured in this session, so there is nothing to coach yet.",
      strengths: [],
      fixes: [
        {
          title: "Check your microphone",
          text: "Watch the level bars move in the mic check, then try the same interview again.",
        },
      ],
    };
  }

  const estimate = practiceEstimate(session);
  const parts = estimateParts(session);
  const points = measuredPoints(session);
  const lost = (name: PartName) =>
    parts ? (ESTIMATE_WEIGHTS[name] * (100 - parts[name])) / 100 : 0;
  // The part that cost the most is the first thing to work on.
  const fixes = points.filter(({ good }) => !good).sort((a, b) => lost(b.part) - lost(a.part));
  const strengths = points.filter(({ good }) => good);

  const passed = passedCount(session);
  if (passed > 0) {
    fixes.splice(1, 0, {
      part: "time",
      good: false,
      title: "Prepare for the questions you passed",
      text: `You passed on ${passed} ${passed === 1 ? "question" : "questions"}. Prepare a short example for each: the situation, what you did, and the result.`,
    });
  }

  return {
    source: "rules",
    summary: [
      estimate === null
        ? "There is no Practice Estimate for this session, so this looks only at your pauses and your time."
        : `Your Practice Estimate is ${estimate} out of 100.`,
      fixes.length > 0
        ? `Work on this next: ${lowerFirst(fixes[0].title)}.`
        : estimate === null
          ? "Both were within their targets."
          : "Every measured part was close to its target. Try a harder difficulty next.",
      audio.speakingMs < SHORT_MS &&
        `You spoke for only ${shortTime(audio.speakingMs)}, so treat these numbers as rough.`,
    ]
      .filter(Boolean)
      .join(" "),
    strengths: strengths.slice(0, POINTS).map(plainPoint),
    fixes: fixes.slice(0, POINTS).map(plainPoint),
  };
}

type MeasuredPoint = CoachingPoint & { part: PartName; good: boolean };

function measuredPoints(session: PracticeSession): MeasuredPoint[] {
  const { audio, overrunMs, limitMinutes } = session;
  const words = wordMeasuresOf(session);
  const parts = estimateParts(session);
  const points: MeasuredPoint[] = [];

  if (parts && words?.wordsPerMinute != null) {
    const pace = words.wordsPerMinute;
    const good = parts.rate >= GOOD;
    const inside = pace >= 125 && pace <= 155;
    points.push({
      part: "rate",
      good,
      title: good ? "Speaking rate" : pace < 125 ? "Pick up the pace" : "Slow down",
      text: good
        ? `You spoke at ${pace} words a minute, ${inside ? "inside" : "close to"} the 125–155 target.`
        : pace < 125
          ? `You spoke at ${pace} words a minute, below the 125–155 target. Practise one answer aloud until it flows without stopping to find words.`
          : `You spoke at ${pace} words a minute, above the 125–155 target. Finish each sentence, breathe, then start the next.`,
    });
  }

  if (parts && words?.fillersPerMinute != null) {
    const good = parts.fillers >= GOOD;
    const most = words.fillers[0];
    const count = `${words.fillerCount} ${words.fillerCount === 1 ? "filler" : "fillers"}`;
    points.push({
      part: "fillers",
      good,
      title: good ? "Few filler words" : "Use fewer filler words",
      text: good
        ? words.fillerCount === 0
          ? "There were no filler words in your transcript."
          : `Your transcript has ${count}, or ${words.fillersPerMinute} a minute.`
        : `Your transcript has ${count}, or ${words.fillersPerMinute} a minute. The most used was “${most.filler}” (${most.count}). Leave a short silence where it would go.`,
    });
  }

  const share = pausePercent(session);
  const longest = (audio.longestPauseMs / 1000).toFixed(1);
  const pausesGood = parts ? parts.pauses >= GOOD : share <= 22;
  points.push({
    part: "pauses",
    good: pausesGood,
    title: pausesGood ? "Pauses kept short" : "Shorten the pauses inside answers",
    text: pausesGood
      ? audio.pauseCount === 0
        ? "There were no pauses of half a second or more inside your answers."
        : `Pauses took ${share}% of your answer time. The longest was ${longest}s.`
      : `Pauses took ${share}% of your answer time, and the longest was ${longest}s. Decide your first sentence and your main point before you start speaking.`,
  });

  points.push({
    part: "time",
    good: overrunMs < 1000,
    title: overrunMs < 1000 ? "Kept to time" : "Finish inside the limit",
    text:
      overrunMs < 1000
        ? `You finished within your ${limitMinutes} minute limit.`
        : `You ran ${clockTime(overrunMs)} over your ${limitMinutes} minute limit. Give the result first, then only the detail that supports it.`,
  });
  return points;
}

const plainPoint = ({ title, text }: MeasuredPoint): CoachingPoint => ({ title, text });

const lowerFirst = (text: string) => text[0].toLowerCase() + text.slice(1);
