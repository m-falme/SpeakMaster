"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { correctTranscript, saveSession } from "@/app/session-actions";
import {
  CONNECTION_PROBLEM,
  holdSession,
  onSessionSaved,
  saveOrHold,
  sendHeld,
} from "@/lib/held-sessions";
import { ESTIMATE_WEIGHTS, practiceEstimate } from "@/lib/practice-estimate";
import { INTERVIEWERS } from "@/lib/rooms";
import { ruleCoaching } from "@/lib/rule-coaching";
import {
  applyCorrections,
  clockTime,
  fieldName,
  shortTime,
  wordMeasuresOf,
  type Corrections,
  type PracticeSession,
} from "@/lib/sessions";
import { CoachingPoints, CoachingSummary } from "./coaching";
import { requestCoaching } from "./request-coaching";
import { TranscriptEditor } from "./transcript-editor";

const neverChanges = () => () => {};
const seconds = (ms: number) => `${(ms / 1000).toFixed(1)}s`;

export function SessionReport({
  scope,
  session: initial,
  previous = null,
  unsaved,
  onRetry,
}: {
  scope: string;
  session: PracticeSession;
  /** The attempt this one repeats, for a plain comparison. */
  previous?: PracticeSession | null;
  /** Set when the session has not reached the account yet. */
  unsaved?: { held: boolean; message: string };
  /** Used while the session is unsaved, when the setup page cannot look it up. */
  onRetry?: () => void;
}) {
  const [session, setSession] = useState(initial);
  const [waiting, setWaiting] = useState(unsaved ?? null);
  const [trying, setTrying] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => onSessionSaved(initial.id, () => setWaiting(null)), [initial.id]);

  // Coaching is written once a session has reached the account, and after a correction.
  // A report that opens with coaching from the rules also asks, once, whether a model
  // can replace it. The server decides, and the rules stay on screen until it answers.
  const [upgrading, setUpgrading] = useState(initial.coaching?.source === "rules");
  const { id, correctedAt } = session;
  const wanted = !waiting && (!session.coaching || upgrading);
  useEffect(() => {
    if (!wanted) return;
    let current = true;
    void requestCoaching(id, correctedAt).then((written) => {
      if (!current) return;
      setUpgrading(false);
      setSession((now) =>
        now.correctedAt === correctedAt
          ? { ...now, coaching: written ?? now.coaching ?? ruleCoaching(now) }
          : now,
      );
    });
    return () => {
      current = false;
    };
  }, [wanted, id, correctedAt]);
  // The rules need no connection, so an unsaved session is coached by them.
  const coaching = session.coaching ?? (waiting ? ruleCoaching(session) : null);

  const { audio } = session;
  const words = wordMeasuresOf(session);
  const estimate = practiceEstimate(session);
  const lastWords = previous && wordMeasuresOf(previous);
  const interviewer = INTERVIEWERS.find(({ id }) => id === session.interviewerId);
  const [firstName = "Interviewer"] = interviewer?.name.split(" ") ?? [];
  const noWords = "Complete the transcript to see this";

  async function tryAgain() {
    setTrying(true);
    const answer = await saveOrHold(scope, session, saveSession);
    setWaiting(answer.saved ? null : answer);
    setTrying(false);
  }

  /** Answers with a problem to show, or null once the correction is kept. */
  async function correct(corrections: Corrections): Promise<string | null> {
    // A waiting copy may be on its way, so let it arrive before changing it.
    if (waiting) await sendHeld(scope, saveSession).catch(() => {});
    const answer = await correctTranscript(session.id, corrections).catch(() => ({
      saved: false as const,
      message: CONNECTION_PROBLEM,
    }));
    if (answer.saved) {
      setSession(answer.session);
      setWaiting(null);
      return null;
    }
    if (!waiting) return answer.message;

    const corrected: PracticeSession = {
      ...session,
      transcript: applyCorrections(session.transcript, corrections),
      correctedAt: new Date().toISOString(),
      coaching: null,
    };
    const held = await holdSession(scope, corrected).then(
      () => true,
      () => false,
    );
    setSession(corrected);
    setWaiting({ ...waiting, held });
    return null;
  }

  const pace = words?.wordsPerMinute ?? null;
  return (
    <div className="report">
      <div className="report-head">
        <div>
          <h1 className="display">One-on-One Interview — Session Report</h1>
          <p>
            Completed <LocalDate iso={session.startedAt} /> · {fieldName(session.field)} ·{" "}
            {interviewer?.name} ({session.difficulty}) · Duration {shortTime(session.durationMs)}
          </p>
        </div>
        <div className="report-actions">
          <Link className="btn btn-secondary btn-small" href="/lobby">
            Back to Lobby
          </Link>
          {waiting && onRetry ? (
            <button type="button" className="btn btn-primary btn-small" onClick={onRetry}>
              <span aria-hidden="true">↻</span> Retry Same Session
            </button>
          ) : (
            <Link
              className="btn btn-primary btn-small"
              href={`/setup/interview?retry=${session.id}`}
            >
              <span aria-hidden="true">↻</span> Retry Same Session
            </Link>
          )}
        </div>
      </div>

      {waiting && (
        <div className="report-unsaved" role="status">
          <p>
            <b>Not saved to your account yet.</b> {waiting.message}{" "}
            {waiting.held
              ? "Your measurements and transcript are kept in this browser, and are saved when the connection returns."
              : "This browser could not keep a copy, so stay on this page until it is saved."}
          </p>
          <button type="button" className="mini-btn" disabled={trying} onClick={tryAgain}>
            {trying ? "Saving…" : "Try Again"}
          </button>
        </div>
      )}

      {open ? (
        <section className="card strip" aria-label="Results">
          <span>Your Self-Rating</span>
          <b className="mono">
            {session.selfRating} <small>/ 100</small>
          </b>
          <span className="strip-next">Practice Estimate</span>
          {estimate === null ? (
            "Word-based measures unavailable"
          ) : (
            <b className="mono strip-estimate">
              {estimate} <small>/ 100</small>
            </b>
          )}
          <ul>
            <li>
              Pace <b className="mono">{pace === null ? "—" : `${pace} WPM`}</b>
            </li>
            <li>
              Fillers <b className="mono">{words?.fillerCount ?? "—"}</b>
            </li>
            <li>
              Pauses <b className="mono">{audio.pauseCount}</b>
            </li>
            <li>
              Duration <b className="mono">{shortTime(session.durationMs)}</b>
            </li>
          </ul>
        </section>
      ) : (
        <>
          <section className="card rating-card" aria-label="Your scores">
            <div>
              <div className="scores">
                <div className="score">
                  <span>Your Self-Rating</span>
                  <b className="mono">
                    {session.selfRating} <small>/ 100</small>
                  </b>
                  <em>Submitted before reveal</em>
                </div>
                <div className="score score-estimate">
                  <span>System Practice Estimate</span>
                  <b className="mono">
                    {estimate ?? "—"} {estimate !== null && <small>/ 100</small>}
                  </b>
                  <em>
                    {estimate === null
                      ? "Unavailable"
                      : "Guidance, not an official grade"}
                  </em>
                </div>
              </div>
              <ScoreBar you={session.selfRating} estimate={estimate} />
            </div>
            <div className="rating-notes">
              <CoachingSummary coaching={coaching} refreshed={session.correctedAt !== null} />
              {session.reflection && (
                <p>
                  <b>Your reflection:</b> “{session.reflection}”
                </p>
              )}
              <p className="fine">
                {estimate === null
                  ? "The word-based measures are unavailable, so there is no Practice Estimate and no feedback on your words. The measurements from your microphone are below."
                  : `Your Practice Estimate is calculated from your speaking rate (${ESTIMATE_WEIGHTS.rate}%), filler words (${ESTIMATE_WEIGHTS.fillers}%), pauses (${ESTIMATE_WEIGHTS.pauses}%), and time used (${ESTIMATE_WEIGHTS.time}%).`}
              </p>
              <p className="fine">
                {session.recognized
                  ? "The transcript was written automatically, so it may have mistakes. Edit it below to recalculate the word measurements and the coaching."
                  : words
                    ? "Speech recognition was unavailable, so the word measurements come from the words you typed."
                    : "Speech recognition was unavailable, so parts of your speech were not written. Type them below to get the word measurements."}
              </p>
            </div>
          </section>

          <section className="tiles" aria-label="Measured results">
            <Tile
              name="Speaking Rate"
              value={pace ?? "—"}
              unit={pace === null ? undefined : "WPM"}
              last={lastWords?.wordsPerMinute}
            >
              {pace === null ? noWords : "Words ÷ time spent speaking"}
            </Tile>
            <Tile
              name="Filler Words"
              value={words?.fillerCount ?? "—"}
              unit={words ? `(${words.fillersPerMinute ?? 0} / min)` : undefined}
              last={lastWords?.fillerCount}
            >
              {!words
                ? noWords
                : words.fillers
                    .slice(0, 3)
                    .map(({ filler, count }) => `“${filler}” ${count}`)
                    .join(" · ") || "None in the transcript"}
            </Tile>
            <Tile
              name="Pauses"
              value={audio.pauseCount}
              unit={audio.pauseCount === 1 ? "pause" : "pauses"}
              last={previous?.audio.pauseCount}
            >
              {audio.pauseCount > 0
                ? `Avg ${seconds(audio.pauseTotalMs / audio.pauseCount)} · Longest ${seconds(audio.longestPauseMs)}`
                : "None inside your answers"}
            </Tile>
            <Tile
              name="Duration"
              value={shortTime(session.durationMs)}
              last={previous && shortTime(previous.durationMs)}
            >
              {session.overrunMs >= 1000
                ? `Overtime +${clockTime(session.overrunMs)} (noted gently)`
                : `Within your ${session.limitMinutes} min limit`}
            </Tile>
          </section>

          <CoachingPoints coaching={coaching} />
        </>
      )}

      <TranscriptEditor
        // A saved correction starts a fresh editor.
        key={session.correctedAt}
        session={session}
        interviewerName={firstName}
        open={open}
        onOpen={setOpen}
        onSave={correct}
      />

      <details className="accordion">
        <summary>
          <h2>Full Speech Measurements</h2>
          <span className="badge badge-measured">Estimates</span>
          <span className="accordion-about">
            Speaking time, relative volume, pitch, and word content
          </span>
        </summary>
        <dl className="measures">
          <Measure name="Time spent speaking" value={shortTime(audio.speakingMs)} />
          <Measure
            name="Time in pauses"
            value={seconds(audio.pauseTotalMs)}
            about="Silences of half a second or more inside an answer"
          />
          <Measure
            name="Relative volume"
            value={audio.volumeLevel === null ? "—" : `${audio.volumeLevel} / 100`}
            about="Depends on your microphone, so compare it only with your own sessions"
          />
          <Measure
            name="Volume variation"
            value={audio.volumeRangeDb === null ? "—" : `${audio.volumeRangeDb} dB`}
            about="Between your quieter and louder speech"
          />
          <Measure
            name="Typical pitch"
            value={audio.pitchHz === null ? "—" : `${audio.pitchHz} Hz`}
            about={audio.pitchHz === null ? "Not enough clear voice to measure" : undefined}
          />
          <Measure
            name="Pitch variation"
            value={
              audio.pitchRangeSemitones === null ? "—" : `${audio.pitchRangeSemitones} semitones`
            }
            about="Between your lower and higher speech"
          />
          <Measure
            name="Words"
            value={words ? `${words.wordCount} (${words.distinctWords} different)` : "—"}
          />
          <Measure
            name="Words used most"
            value={
              words?.topWords.map(({ word, count }) => `${word} (${count})`).join(", ") || "—"
            }
          />
        </dl>
        <p className="measures-note">
          Automatic transcripts can leave out sounds like “um” and “uh”, so the filler count may be
          low. Add them to the transcript if you remember them.
        </p>
      </details>
    </div>
  );
}

/** Both scores on one line. The boxes above already say them in words. */
function ScoreBar({ you, estimate }: { you: number; estimate: number | null }) {
  // The lower score is labelled on its left and the higher on its right, so the
  // labels stay apart. Near the ends of the bar a label turns inwards to fit.
  const side = (score: number, lower: boolean) =>
    (lower ? score >= 20 : score > 75) ? "score-label-left" : "score-label-right";
  return (
    <div aria-hidden="true">
      <div className="score-labels">
        <span className={side(you, estimate === null || you <= estimate)} style={{ left: `${you}%` }}>
          You · {you}
        </span>
        {estimate !== null && (
          <span
            className={`score-label-estimate ${side(estimate, estimate < you)}`}
            style={{ left: `${estimate}%` }}
          >
            Estimate · {estimate}
          </span>
        )}
      </div>
      <div className="score-bar">
        {estimate !== null && (
          <span
            style={{
              left: `${Math.min(you, estimate)}%`,
              width: `${Math.abs(you - estimate)}%`,
            }}
          />
        )}
        <i style={{ left: `${you}%` }} />
        {estimate !== null && <i className="mark-estimate" style={{ left: `${estimate}%` }} />}
      </div>
      <div className="score-scale mono">
        <span>0</span>
        <span>50</span>
        <span>100</span>
      </div>
    </div>
  );
}

function Tile({
  name,
  value,
  unit,
  last,
  children,
}: {
  name: string;
  value: string | number;
  unit?: string;
  last?: string | number | null;
  children: React.ReactNode;
}) {
  return (
    <div className="card tile">
      <div>
        <h2>{name}</h2>
        <span>Local</span>
      </div>
      <b className="mono">
        {value} {unit && <small>{unit}</small>}
      </b>
      <p>
        {children}
        {last !== null && last !== undefined && ` · Last attempt ${last}`}
      </p>
    </div>
  );
}

function Measure({ name, value, about }: { name: string; value: string; about?: string }) {
  return (
    <div>
      <dt>{name}</dt>
      <dd>
        <b>{value}</b>
        {about && <small>{about}</small>}
      </dd>
    </div>
  );
}

/** Only the browser knows the user's time zone, so the server shows the UTC day. */
function LocalDate({ iso }: { iso: string }) {
  const show = (timeZone?: string) =>
    new Date(iso).toLocaleDateString("en-US", { dateStyle: "medium", timeZone });
  return useSyncExternalStore(
    neverChanges,
    () => show(),
    () => show("UTC"),
  );
}
