import {
  MAX_DOCUMENT,
  MAX_EARLIER,
  MAX_SAID,
  type ReplyAnswer,
  type ReplyRequest,
} from "@/lib/ai/interviewer";
import { borrowsFrom } from "./private-text";
import type { Question } from "./questions";

/** What was said around the moment the interviewer replies. */
export type Moment = {
  kind: ReplyRequest["kind"];
  question: Question;
  answer: string;
  earlier: { question: Question; answer: string }[];
};

export type LiveLine = { status: "line"; question: Question } | { status: "none" | "unavailable" };

/** The interview's one way to ask for a live line. Tests give it a stand-in. */
export type LiveInterviewer = (moment: Moment, signal: AbortSignal) => Promise<LiveLine>;

/** A little longer than the server allows itself. */
const PATIENCE_MS = 16_000;

export const SAVED_INSTEAD =
  "Spoke about something in your CV or job description. The line itself stays in your browser.";

export function liveInterviewer(
  about: Pick<ReplyRequest, "interviewerId" | "field" | "difficulty" | "cv" | "jobDescription">,
): LiveInterviewer {
  const cv = about.cv?.slice(0, MAX_DOCUMENT) ?? null;
  const jobDescription = about.jobDescription?.slice(0, MAX_DOCUMENT) ?? null;

  return async ({ kind, question, answer, earlier }, signal) => {
    const request: ReplyRequest = {
      ...about,
      cv,
      jobDescription,
      kind,
      question: question.text,
      answer: answer.slice(-MAX_SAID),
      earlier: earlier
        .slice(-MAX_EARLIER)
        .map((turn) => ({ question: turn.question.text, answer: turn.answer.slice(-MAX_SAID) })),
    };
    const response = await fetch("/api/interview/reply", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(request),
      signal: AbortSignal.any([signal, AbortSignal.timeout(PATIENCE_MS)]),
    });
    if (!response.ok) return { status: "unavailable" };
    const reply = (await response.json()) as ReplyAnswer;
    if (reply.status !== "line") return reply;

    // Only what the saved transcript already shows counts as known.
    const known = [...earlier, { question, answer }]
      .map((turn) => `${turn.question.savedText ?? turn.question.text}\n${turn.answer}`)
      .concat(about.field)
      .join("\n");
    const isPrivate = borrowsFrom(reply.text, `${cv ?? ""}\n${jobDescription ?? ""}`, known);
    return {
      status: "line",
      question: { text: reply.text, ...(isPrivate && { savedText: SAVED_INSTEAD }) },
    };
  };
}
