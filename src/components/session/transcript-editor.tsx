"use client";

import { useState } from "react";
import {
  clockTime,
  MAX_LINE_LENGTH,
  type Corrections,
  type PracticeSession,
} from "@/lib/sessions";
import { changedWords, findFillers } from "@/lib/speech/words";

type Edit = { index: number; text: string };

export function TranscriptEditor({
  session,
  interviewerName,
  open,
  onOpen,
  onSave,
}: {
  session: PracticeSession;
  interviewerName: string;
  open: boolean;
  onOpen: (open: boolean) => void;
  onSave: (corrections: Corrections) => Promise<string | null>;
}) {
  const { transcript } = session;
  /** Every edit in order, so Undo steps back through them. */
  const [edits, setEdits] = useState<readonly Edit[]>([]);
  const [editing, setEditing] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const latest = new Map(edits.map(({ index, text }) => [index, text]));
  const pending = [...latest].filter(([index, text]) => text !== transcript[index].text);
  const spoken = transcript.some(({ who }) => who === "you");

  function finishEdit(index: number, value: string) {
    const text = value.replace(/\s+/g, " ").trim();
    const before = latest.get(index) ?? transcript[index].text;
    setEditing(null);
    if (text !== before) setEdits([...edits, { index, text }]);
  }

  async function save() {
    setSaving(true);
    setProblem(await onSave(Object.fromEntries(pending)));
    setSaving(false);
  }

  return (
    <details
      className="accordion transcript"
      open={open}
      onToggle={(event) => onOpen(event.currentTarget.open)}
    >
      <summary>
        <h2>Transcript &amp; Correction</h2>
        <span className="badge badge-measured">Editable</span>
        <span className="accordion-about" role="status">
          {pending.length > 0
            ? `${pending.length} ${pending.length === 1 ? "correction" : "corrections"} pending`
            : session.correctedAt
              ? "Corrections saved. The word measurements and coaching are refreshed."
              : "Edit misheard words to refresh WPM, fillers, and coaching (audio signals stay unchanged)"}
        </span>
      </summary>

      <div className="transcript-body">
        <ol className="transcript-lines">
          {transcript.map((line, index) => {
            const text = latest.get(index) ?? line.text;
            return (
              <li key={index}>
                <span className="mono">{clockTime(line.atMs)}</span>
                <b>{line.who === "interviewer" ? interviewerName : line.typed ? "You (written)" : "You"}:</b>{" "}
                {line.who === "interviewer" ? (
                  line.text
                ) : editing === index ? (
                  <textarea
                    className="text-area"
                    rows={2}
                    aria-label={`What you said at ${clockTime(line.atMs)}`}
                    defaultValue={text}
                    maxLength={MAX_LINE_LENGTH}
                    autoFocus
                    onBlur={(event) => finishEdit(index, event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" && !event.shiftKey) {
                        event.preventDefault();
                        event.currentTarget.blur();
                      }
                      if (event.key === "Escape") setEditing(null);
                    }}
                  />
                ) : (
                  <button
                    type="button"
                    className="transcript-line"
                    title="Edit this line"
                    disabled={saving}
                    onClick={() => setEditing(index)}
                  >
                    <LineText text={text} edited={text !== line.text} missing={!line.text} />
                  </button>
                )}
              </li>
            );
          })}
          {!spoken && <li>No speech was heard in this session.</li>}
        </ol>

        <div className="transcript-side">
          {pending.length > 0 && (
            <div className="corrections">
              <h3>{pending.length === 1 ? "Pending correction" : "Pending corrections"}</h3>
              <ul>
                {pending.map(([index, text]) => (
                  <li key={index}>
                    <span>{describe(transcript[index].text, text)}</span>
                    <span className="mono">{clockTime(transcript[index].atMs)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <p className="transcript-help">
            Click one of your lines to correct it. <b>Saving updates word-based metrics</b> (WPM,
            fillers, and word content), your Practice Estimate, and the coaching.{" "}
            <b>Audio-signal metrics</b> (pauses, volume, pitch, duration) stay unchanged.
          </p>
          {problem && (
            <p className="note note-error" role="alert">
              {problem} Your corrections are still here.
            </p>
          )}
          <div className="transcript-actions">
            <button
              type="button"
              className="btn btn-secondary"
              disabled={edits.length === 0 || saving}
              onClick={() => setEdits(edits.slice(0, -1))}
            >
              Undo
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={pending.length === 0 || saving}
              onClick={save}
            >
              {saving ? "Saving…" : "Save & Recalculate"}
            </button>
          </div>
        </div>
      </div>
    </details>
  );
}

function LineText({
  text,
  edited,
  missing,
}: {
  text: string;
  edited: boolean;
  missing: boolean;
}) {
  if (!text) {
    return (
      <i className="transcript-gap">
        {edited
          ? "This line will be removed."
          : "You spoke here, but it was not written. Click to type what you said."}
      </i>
    );
  }
  const parts: React.ReactNode[] = [];
  let at = 0;
  for (const { start, end } of findFillers(text)) {
    parts.push(
      text.slice(at, start),
      <mark key={start} className="filler">
        {text.slice(start, end)}
      </mark>,
    );
    at = end;
  }
  parts.push(text.slice(at));
  return <span className={edited || missing ? "edited" : undefined}>{parts}</span>;
}

/** One short line for the pending list, such as “garage” → “Daraja”. */
function describe(before: string, after: string): string {
  if (!after) return "Line removed";
  if (!before) return "Missing words typed in";
  const [first, ...more] = changedWords(before, after);
  if (!first) return "Spacing changed";
  const change =
    first.from && first.to
      ? `“${first.from}” → “${first.to}”`
      : first.to
        ? `Added “${first.to}”`
        : `Removed “${first.from}”`;
  return more.length > 0 ? `${change} and ${more.length} more` : change;
}
