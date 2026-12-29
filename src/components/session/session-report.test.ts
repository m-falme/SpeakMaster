import { act, createElement, isValidElement, StrictMode, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { correctTranscript } from "@/app/session-actions";
import type { Coaching } from "@/lib/coaching";
import { ruleCoaching } from "@/lib/rule-coaching";
import { newSession, type PracticeSession } from "@/lib/sessions";
import { CoachingSummary } from "./coaching";
import { SessionReport } from "./session-report";
import { TranscriptEditor } from "./transcript-editor";

vi.mock("@/app/session-actions", () => ({ correctTranscript: vi.fn(), saveSession: vi.fn() }));

const session = newSession(
  {
    retryOf: null,
    field: "Nursing",
    interviewerId: "amina-hassan",
    difficulty: "Easy",
    limitMinutes: 10,
  },
  {
    startedAt: "2026-12-28T09:00:00.000Z",
    durationMs: 90_000,
    overrunMs: 0,
    audio: {
      speakingMs: 30_000,
      pauseCount: 1,
      pauseTotalMs: 700,
      longestPauseMs: 700,
      volumeLevel: 50,
      volumeRangeDb: 8,
      pitchHz: 180,
      pitchRangeSemitones: 4,
    },
    transcript: [{ atMs: 2000, who: "you", text: "I care for patients every day." }],
    recognized: true,
  },
  { selfRating: 60, reflection: null },
);
const point = { title: "Add an example", text: "Describe one patient." };
const AI: Coaching = { source: "ai", summary: "By AI.", strengths: [point], fixes: [point] };
const RULES: Coaching = { ...ruleCoaching(session), summary: "Saved earlier." };

let root: Root;
let shown: ReactNode;
let requests: string[];
let answer: (response: Response) => Promise<void>;

/**
 * Runs the real report's state and effects, and keeps what it would show.
 * Nothing is drawn, so React needs only the outline of a page.
 */
function Probe({ saved }: { saved: PracticeSession }) {
  shown = SessionReport({ scope: "test", session: saved });
  return null;
}

/** Opens the report. Calling it again draws the same open report once more. */
const open = (saved: PracticeSession) =>
  act(async () => root.render(createElement(StrictMode, null, createElement(Probe, { saved }))));

/** The properties given to one part of the report. */
function partOf<P>(part: (props: P) => ReactNode, node: ReactNode): P | undefined {
  if (Array.isArray(node)) {
    for (const child of node) {
      const found = partOf(part, child);
      if (found) return found;
    }
  }
  if (!isValidElement<{ children?: ReactNode }>(node)) return undefined;
  return node.type === part ? (node.props as P) : partOf(part, node.props.children);
}
const coaching = () => partOf(CoachingSummary, shown)?.coaching;

beforeEach(() => {
  const document = { activeElement: null, addEventListener() {} };
  const window = Object.assign(new EventTarget(), { document, HTMLIFrameElement: class {} });
  vi.stubGlobal("window", window);
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  requests = [];
  vi.stubGlobal("fetch", (path: string) => {
    requests.push(path);
    return new Promise<Response>((resolve) => {
      answer = (response) => act(async () => resolve(response));
    });
  });
  const container = {
    nodeType: 1,
    nodeName: "DIV",
    tagName: "DIV",
    ownerDocument: document,
    addEventListener() {},
  };
  root = createRoot(container as unknown as Element);
});
afterEach(async () => {
  await act(async () => root.unmount());
  vi.unstubAllGlobals();
});

const ADDRESS = `/api/sessions/${session.id}/coaching`;

test("coaching from the rules stays on screen until AI coaching replaces it", async () => {
  await open({ ...session, coaching: RULES });
  expect(requests).toEqual([ADDRESS]);
  expect(coaching()).toEqual(RULES);

  await answer(Response.json(AI));
  expect(coaching()).toEqual(AI);
  expect(requests).toHaveLength(1);
});

test.each([
  ["the server keeps the rules", () => Response.json(RULES)],
  ["the request fails", () => new Response(null, { status: 500 })],
])("when %s, the coaching stays and is not asked for again", async (_, response) => {
  await open({ ...session, coaching: RULES });
  await answer(response());
  expect(coaching()).toEqual(RULES);
  await open({ ...session, coaching: RULES });
  expect(requests).toHaveLength(1);
});

test("saved AI coaching is shown without asking", async () => {
  await open({ ...session, coaching: AI });
  expect(coaching()).toEqual(AI);
  expect(requests).toEqual([]);
});

test("a new report whose coaching comes from the rules does not ask twice", async () => {
  await open(session);
  expect(coaching()).toBeNull();
  await answer(Response.json(RULES));
  expect(coaching()).toEqual(RULES);
  expect(requests).toHaveLength(1);
});

test("a correction during the upgrade gets coaching about the new words only", async () => {
  await open({ ...session, coaching: RULES });
  const answerOld = answer;
  const corrected = { ...session, correctedAt: "2026-12-28T10:00:00.000Z", coaching: null };
  vi.mocked(correctTranscript).mockResolvedValue({ saved: true, session: corrected });
  await act(async () => {
    await partOf(TranscriptEditor, shown)!.onSave({});
  });
  expect(requests).toHaveLength(2);

  await answerOld(Response.json({ ...AI, summary: "About the old words." }));
  expect(coaching()).toBeNull();
  await answer(Response.json(AI));
  expect(coaching()).toEqual(AI);
  expect(requests).toHaveLength(2);
});
