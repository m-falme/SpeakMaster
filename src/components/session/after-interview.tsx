"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { saveSession } from "@/app/session-actions";
import { Arrow } from "@/components/arrow";
import { saveOrHold } from "@/lib/held-sessions";
import { MAX_REFLECTION, newSession, shortTime, type PracticeSession } from "@/lib/sessions";
import type { FinishedInterview } from "./interview-session";
import { SessionReport } from "./session-report";
import { useLeaveWarning } from "./use-leave-warning";

type Unsaved = { session: PracticeSession; held: boolean; message: string };

const ANCHORS = [
  { at: 0, name: "Rough" },
  { at: 50, name: "Solid" },
  { at: 75, name: "Strong" },
  { at: 100, name: "Ready for the Real Room" },
];

/** The self-rating comes first. The results stay hidden until it is given. */
export function AfterInterview({
  scope,
  finished: { plan, interview, result },
  onRetry,
}: {
  scope: string;
  finished: FinishedInterview;
  onRetry: (sessionId: string) => void;
}) {
  const router = useRouter();
  const { transcriber } = useSyncExternalStore(interview.subscribe, interview.view, interview.view);
  const [rating, setRating] = useState(50);
  const [reflection, setReflection] = useState("");
  const [step, setStep] = useState<"rating" | "writing" | "saving">("rating");
  const [unsaved, setUnsaved] = useState<Unsaved | null>(null);
  const submitted = useRef(false);
  const closing = useRef<ReturnType<typeof setTimeout>>(undefined);

  // The speech model stops when the user leaves. The short wait keeps it alive
  // when React only re-runs this effect, as it does during development.
  useEffect(() => {
    clearTimeout(closing.current);
    return () => {
      closing.current = setTimeout(() => interview.close());
    };
  }, [interview]);

  useLeaveWarning(!unsaved && step === "rating", "Leave now? This interview will not be saved.");

  async function reveal() {
    setStep("writing");
    await interview.transcriber.idle();
    await save();
  }

  async function save() {
    if (submitted.current) return;
    submitted.current = true;
    setStep("saving");
    const recognized = interview.transcriber.state.status === "ready";
    // Speech still waiting becomes an empty line, so it is read after closing.
    interview.close();
    const session = newSession(
      plan.settings,
      { ...result, transcript: interview.transcript(), recognized },
      { selfRating: rating, reflection: reflection.trim() || null },
    );
    const answer = await saveOrHold(scope, session, saveSession);
    if (answer.saved) router.push(`/sessions/${session.id}`);
    else setUnsaved({ session, held: answer.held, message: answer.message });
  }

  if (unsaved) {
    return (
      <SessionReport
        scope={scope}
        session={unsaved.session}
        unsaved={unsaved}
        onRetry={() => onRetry(unsaved.session.id)}
      />
    );
  }

  const { status, waiting, progress } = transcriber;
  return (
    <section className="gate" aria-labelledby="gate-title">
      <p className="done-pill">✓ Session complete</p>
      <h1 className="display" id="gate-title">
        Session complete — how do you feel you did?
      </h1>
      <p className="gate-about">
        One-on-One Interview • {shortTime(result.durationMs)} • {plan.topic}
      </p>

      <output className="gate-readout mono" htmlFor="self-rating">
        {rating}
        <span> / 100</span>
      </output>
      <label className="gate-label" htmlFor="self-rating">
        Your self-rating
      </label>
      <input
        id="self-rating"
        type="range"
        className="slider"
        style={{ "--filled": `${rating}%` } as CSSProperties}
        min={0}
        max={100}
        value={rating}
        disabled={step !== "rating"}
        onChange={(event) => setRating(event.target.valueAsNumber)}
      />
      <ul className="gate-anchors">
        {ANCHORS.map(({ at, name }) => (
          <li key={at} style={{ left: `${at}%` }}>
            <b className="mono">{at}</b>
            {name}
          </li>
        ))}
      </ul>

      <label className="gate-reflection">
        <span>
          One-line reflection <small>Optional</small>
        </span>
        <input
          type="text"
          className="text-area"
          maxLength={MAX_REFLECTION}
          value={reflection}
          disabled={step !== "rating"}
          onChange={(event) => setReflection(event.target.value)}
        />
      </label>

      <button
        type="button"
        className="btn btn-primary btn-wide"
        disabled={step !== "rating"}
        onClick={reveal}
      >
        {step === "rating" ? (
          <>
            Reveal Practice Estimate <Arrow />
          </>
        ) : step === "writing" ? (
          "Finishing your transcript…"
        ) : (
          "Saving your session…"
        )}
      </button>

      {step === "writing" ? (
        <div className="gate-waiting" role="status">
          <p>
            {status === "loading"
              ? `The speech model is ${Math.floor(progress * 100)}% downloaded. Your words are written after that.`
              : `${waiting} ${waiting === 1 ? "part" : "parts"} of your speech still to write.`}
          </p>
          <button type="button" className="link-btn" onClick={save}>
            Continue without waiting. I will type what is missing.
          </button>
        </div>
      ) : (
        <p className="gate-locked">
          <span aria-hidden="true">🔒</span> Your Practice Estimate and coaching stay hidden
          until you rate yourself.
        </p>
      )}
    </section>
  );
}
