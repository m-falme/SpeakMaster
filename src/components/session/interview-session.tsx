"use client";

import { useEffect, useRef, useState } from "react";
import { Interview, type InterviewResult } from "@/lib/interview/engine";
import type { LiveInterviewer } from "@/lib/interview/live";
import type { Question } from "@/lib/interview/questions";
import type { Person } from "@/lib/rooms";
import type { SessionSettings } from "@/lib/sessions";
import { SpeechMeter } from "@/lib/speech/signal";
import { WhisperRecognizer } from "@/lib/speech/whisper";
import { InterviewDoor } from "./interview-door";
import { InterviewRoom } from "./interview-room";
import { MicCheck } from "./mic-check";
import { useDevices } from "./use-devices";
import { useLeaveWarning } from "./use-leave-warning";

/** Everything decided on the setup screen for one interview. */
export type InterviewPlan = {
  topic: string;
  interviewer: Person;
  camera: boolean;
  questions: readonly Question[];
  /** Null when no live AI is set up, so only the prepared questions are asked. */
  live: LiveInterviewer | null;
  settings: SessionSettings;
};

export type FinishedInterview = {
  plan: InterviewPlan;
  interview: Interview;
  result: InterviewResult;
};

type Stage = "check" | "door" | "room";

/** The mic check, the door, and the room. It owns the microphone and camera. */
export function InterviewSession({
  plan,
  onCancel,
  onFinish,
}: {
  plan: InterviewPlan;
  onCancel: () => void;
  onFinish: (finished: FinishedInterview) => void;
}) {
  const [stage, setStage] = useState<Stage>("check");
  const [interview, setInterview] = useState<Interview | null>(null);
  const [checkMeter, setCheckMeter] = useState(() => new SpeechMeter());
  /** Closed with the session, unless a finished interview was handed on. */
  const unfinished = useRef<Interview | null>(null);
  const stageDialog = useRef<HTMLDialogElement>(null);
  const [leaving, setLeaving] = useState(false);

  const devices = useDevices((samples) => {
    if (stage === "check") checkMeter.push(samples);
    else interview?.hear(samples);
  });

  useLeaveWarning(stage !== "check", "Leave this interview? Nothing from it will be saved.");

  useEffect(() => () => unfinished.current?.close(), []);

  useEffect(() => {
    if (stage !== "check" && !stageDialog.current?.open) stageDialog.current?.showModal();
  }, [stage]);

  async function chooseMic(deviceId?: string) {
    setCheckMeter(new SpeechMeter());
    if (!(await devices.openMic(deviceId)) || unfinished.current) return;
    // The speech model is only fetched once the user has allowed the microphone.
    const created = new Interview(
      plan.questions,
      plan.settings.limitMinutes * 60_000,
      new WhisperRecognizer(),
      plan.live,
    );
    unfinished.current = created;
    setInterview(created);
    void created.transcriber.load();
  }

  async function allow() {
    await chooseMic();
    if (plan.camera) await devices.openCamera();
  }

  function finish() {
    if (!interview) return;
    const result = interview.end();
    unfinished.current = null;
    onFinish({ plan, interview, result });
  }

  if (stage === "check") {
    return (
      <MicCheck
        plan={plan}
        devices={devices}
        meter={checkMeter}
        interview={interview}
        onAllow={allow}
        onChooseMic={chooseMic}
        onCancel={onCancel}
        onContinue={() => setStage("door")}
      />
    );
  }

  return (
    <dialog
      ref={stageDialog}
      className="stage"
      tabIndex={-1}
      aria-label={`One-on-One Interview with ${plan.interviewer.name}`}
      onCancel={(event) => {
        // Escape asks first, so one key press cannot end an interview.
        event.preventDefault();
        if (stage === "room") setLeaving(true);
      }}
    >
      {stage === "door" || !interview ? (
        <InterviewDoor interviewer={plan.interviewer} onOpen={() => setStage("room")} />
      ) : (
        <InterviewRoom
          plan={plan}
          devices={devices}
          interview={interview}
          leaving={leaving}
          onLeaving={setLeaving}
          onLeave={onCancel}
          onEnd={finish}
        />
      )}
    </dialog>
  );
}
