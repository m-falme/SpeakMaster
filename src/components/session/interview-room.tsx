"use client";

import { useEffect, useEffectEvent, useRef, useState, useSyncExternalStore } from "react";
import { Arrow } from "@/components/arrow";
import { Photo } from "@/components/photo";
import type { Interview, InterviewView } from "@/lib/interview/engine";
import { portraitOf } from "@/lib/rooms";
import { clockTime, MAX_LINE_LENGTH } from "@/lib/sessions";
import type { InterviewPlan } from "./interview-session";
import { Office } from "./office";
import { SelfView } from "./self-view";
import type { Devices } from "./use-devices";

/** How much of the level each of the five mic bars shows. */
const MIC_BARS = [0.45, 0.8, 0.6, 1, 0.5];

export function InterviewRoom({
  plan,
  devices,
  interview,
  leaving,
  onLeaving,
  onLeave,
  onEnd,
}: {
  plan: InterviewPlan;
  devices: Devices;
  interview: Interview;
  leaving: boolean;
  onLeaving: (leaving: boolean) => void;
  onLeave: () => void;
  onEnd: () => void;
}) {
  const view = useSyncExternalStore(interview.subscribe, interview.view, interview.view);
  const { interviewer, topic } = plan;
  const { mic, camera } = devices;
  const micWorking = mic.status === "on";
  /** The camera was running at the check, so it may be switched on again. */
  const [usesCamera] = useState(camera.status === "on");
  const [firstName] = interviewer.name.split(" ");

  useEffect(() => {
    interview.start();
    const timer = setInterval(interview.refresh, 100);
    return () => clearInterval(timer);
  }, [interview]);

  // The interviewer has closed the interview, so it ends once that is read.
  const end = useEffectEvent(onEnd);
  const { over } = view;
  const readingMs = Math.min(25_000, Math.max(5_000, view.question.text.split(" ").length * 380));
  useEffect(() => {
    if (!over || leaving) return;
    const timer = setTimeout(end, readingMs);
    return () => clearTimeout(timer);
  }, [over, leaving, readingMs]);

  // Time without a microphone, or spent deciding to leave, is not practice.
  useEffect(() => {
    if (!micWorking || leaving) interview.pause();
  }, [interview, micWorking, leaving]);

  return (
    <div className="room">
      <Office interviewer={interviewer} listening={view.answering} />

      <div className="room-top">
        <div className="room-chip">
          <button type="button" onClick={() => onLeaving(true)}>
            <Arrow back /> Leave Room
          </button>
          <span className="chip-line" aria-hidden="true">
            |
          </span>
          <strong>One-on-One Interview</strong>
          <span className="room-topic">· {topic}</span>
        </div>
        <div className="room-chip">
          <span className="live-dot" aria-hidden="true" />
          Local Audio {usesCamera && "& Camera "}· Nothing Stored
        </div>
      </div>

      <div className="nameplate">
        <span className="nameplate-photo">
          <Photo src={portraitOf(interviewer)} at="50% 15%" width={84} first />
        </span>
        <div>
          <b className="display">{interviewer.name}</b>
          <small>
            {interviewer.role} · {interviewer.tag}
          </small>
        </div>
        <span className="stand-in">Stand-in interviewer</span>
      </div>
      <p className="stand-in-note">
        {firstName} is a stand-in for now, shown as text with no voice yet. {liveNote(view)}
      </p>

      {camera.stream && (
        <div className="self-pip">
          <SelfView stream={camera.stream} />
          <span className="pip-state">● Camera on</span>
          <span className="view-label">You</span>
        </div>
      )}

      <div className="room-dock">
        {!micWorking && !over && (
          <div className="room-alert" role="alert">
            <span>
              {mic.status === "asking"
                ? "Waiting for your microphone…"
                : "Your microphone was disconnected, so the interview is paused."}
            </span>
            <button
              type="button"
              className="hud-btn"
              disabled={mic.status === "asking"}
              onClick={() => devices.openMic()}
            >
              Reconnect Mic
            </button>
          </div>
        )}

        <div className="captions">
          <p className="caption-question" aria-live="polite">
            <strong>{interviewer.name}</strong>
            {view.kind === "follow-up" && <span className="follow-up">✦ Follow-up</span>} “
            {view.question.text}”
          </p>
          <div className="caption-answer">
            <p>
              <strong>You</strong> {view.draft ? `“${view.draft}”` : answerHint(view)}
            </p>
          </div>
          {!over && <WriteAnswer interview={interview} paused={view.paused} />}
          <p className="caption-draft" role="status">
            {view.thinking ? `${firstName} has heard your answer. The next line is on its way.` : draftNote(view)}
          </p>
        </div>

        <div className="controls">
          <div className="timer" data-near-end={view.nearEnd}>
            <Clock remainingMs={view.remainingMs} />
          </div>
          <div className="controls-centre">
            {over ? null : view.paused ? (
              <button
                type="button"
                className="hud-btn"
                disabled={!micWorking}
                onClick={() => interview.resume()}
              >
                <span aria-hidden="true">▶</span> Resume
              </button>
            ) : (
              <button type="button" className="hud-btn" onClick={() => interview.pause()}>
                <span aria-hidden="true">❚❚</span> Pause
              </button>
            )}
            {!view.isClosing && !over && (
              <button
                type="button"
                className="hud-btn hud-next"
                disabled={view.paused}
                onClick={() => interview.next()}
              >
                Next Question <Arrow />
              </button>
            )}
            <button type="button" className="hud-btn hud-end" onClick={onEnd}>
              <span aria-hidden="true">■</span> End Session
            </button>
          </div>
          <div className="controls-right">
            <span className="mic-bars" data-off={view.paused} aria-hidden="true">
              {MIC_BARS.map((share, index) => (
                <i key={index} style={{ height: `${3 + (view.level / 100) * share * 15}px` }} />
              ))}
            </span>
            <span>{view.paused ? "Mic Paused" : "Mic Active"}</span>
            {usesCamera && (
              <button
                type="button"
                className="hud-btn hud-small"
                aria-pressed={camera.stream !== null}
                disabled={camera.status === "asking"}
                onClick={() => (camera.stream ? devices.closeCamera() : devices.openCamera())}
              >
                <span aria-hidden="true">◉</span> Self-view {camera.stream ? "on" : "off"}
              </button>
            )}
          </div>
        </div>
      </div>

      {leaving && <LeaveDialog onStay={() => onLeaving(false)} onLeave={onLeave} />}
    </div>
  );
}

function Clock({ remainingMs }: { remainingMs: number }) {
  const over = remainingMs < 0;
  // Rounded up while counting down, so the clock starts on the full time.
  const shown = over ? -remainingMs : Math.ceil(remainingMs / 1000) * 1000;
  return (
    <>
      <span className="mono">
        {over && "+"}
        {clockTime(shown)}
      </span>
      <span>{over ? "over" : "left"}</span>
    </>
  );
}

/** Says plainly which parts of the conversation are live right now. */
function liveNote({ live, transcriber }: InterviewView): string {
  if (live === "off") {
    return "Live follow-ups are unavailable, so only prepared questions are asked.";
  }
  if (live === "failed") {
    return "Live follow-ups are unavailable right now, so prepared questions are asked instead.";
  }
  return {
    loading: "Live follow-ups start once the speech model is ready. Until then, questions are prepared.",
    ready: "Some questions are prepared. Follow-ups are written by AI from what you say.",
    failed: "Your speech cannot be written down, so live follow-ups need a written answer.",
  }[transcriber.status];
}

/** For an answer that is easier to write, or a "pass" that was not heard. */
function WriteAnswer({ interview, paused }: { interview: Interview; paused: boolean }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");

  // The interviewer waits only while something is being written.
  const isWriting = open && text.trim() !== "";
  useEffect(() => {
    interview.setWriting(isWriting);
    return () => interview.setWriting(false);
  }, [interview, isWriting]);

  if (!open) {
    return (
      <button type="button" className="write-open" onClick={() => setOpen(true)}>
        Write instead
      </button>
    );
  }
  return (
    <form
      className="write-answer"
      onSubmit={(event) => {
        event.preventDefault();
        if (!isWriting) return;
        interview.setWriting(false);
        interview.write(text);
        setText("");
        setOpen(false);
      }}
    >
      <input
        type="text"
        aria-label="Write your answer"
        placeholder="Write your answer, or pass"
        maxLength={MAX_LINE_LENGTH}
        value={text}
        autoFocus
        onChange={(event) => setText(event.target.value)}
      />
      <button type="submit" className="hud-btn hud-small" disabled={!isWriting || paused}>
        Send
      </button>
      <button
        type="button"
        className="hud-btn hud-small"
        onClick={() => {
          setText("");
          setOpen(false);
        }}
      >
        Cancel
      </button>
    </form>
  );
}

function answerHint({ paused, answering, isClosing, over }: InterviewView): string {
  if (over) return "The interview is over. Your self-rating is next.";
  if (paused) return "Paused. The clock and the measurements have stopped.";
  if (answering) return "…";
  return isClosing
    ? "Ask your question, or say that you have none."
    : "Answer out loud when you are ready, or say “pass”.";
}

function draftNote({ nearEnd, over, remainingMs, transcriber }: InterviewView): string {
  if (over) return "The clock and the measurements have stopped.";
  const draft = {
    loading: `Speech model ${Math.floor(transcriber.progress * 100)}% downloaded · Your words appear here once it is ready`,
    ready: "Live captions on · Draft transcript saved after session, editable",
    failed:
      "Speech recognition is unavailable · Your speech is still measured, and you can type the transcript afterwards",
  }[transcriber.status];
  if (remainingMs < 0) return `Time is up. Finish your thought, you will not be cut off · ${draft}`;
  return nearEnd ? `About a minute left · ${draft}` : draft;
}

function LeaveDialog({ onStay, onLeave }: { onStay: () => void; onLeave: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const stay = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    dialog.current?.showModal();
    stay.current?.focus();
  }, []);

  return (
    <dialog
      ref={dialog}
      className="leave"
      aria-labelledby="leave-title"
      onCancel={(event) => {
        event.preventDefault();
        event.stopPropagation();
        onStay();
      }}
    >
      <h2 className="display" id="leave-title">
        Leave this interview?
      </h2>
      <p>Nothing from it will be saved. To keep your results, stay and choose End Session.</p>
      <div>
        <button type="button" className="btn btn-secondary" onClick={onLeave}>
          Leave Without Saving
        </button>
        <button type="button" className="btn btn-primary" onClick={onStay} ref={stay}>
          Stay in the Room
        </button>
      </div>
    </dialog>
  );
}
