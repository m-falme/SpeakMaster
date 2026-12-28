"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Arrow } from "@/components/arrow";
import type { Interview } from "@/lib/interview/engine";
import type { SpeechMeter } from "@/lib/speech/signal";
import type { InterviewPlan } from "./interview-session";
import { SelfView } from "./self-view";
import type { Device, Devices } from "./use-devices";

const BARS = 16;

const PROBLEMS: Record<NonNullable<Device["problem"]>, (name: string) => string> = {
  denied: (name) =>
    `Your browser blocked the ${name}. Allow it for this site in your browser’s address bar, then try again.`,
  missing: (name) => `No ${name} was found. Plug one in, then try again.`,
  busy: (name) => `The ${name} could not start. Another app may be using it.`,
  unsupported: (name) => `This browser cannot use the ${name} here. Try a recent Chrome or Edge.`,
  lost: (name) => `The ${name} was disconnected.`,
};

export function MicCheck({
  plan,
  devices,
  meter,
  interview,
  onAllow,
  onChooseMic,
  onCancel,
  onContinue,
}: {
  plan: InterviewPlan;
  devices: Devices;
  meter: SpeechMeter;
  interview: Interview | null;
  onAllow: () => void;
  onChooseMic: (deviceId?: string) => void;
  onCancel: () => void;
  onContinue: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const { mic, camera } = devices;
  const [levels, setLevels] = useState<readonly number[]>([]);
  const [heard, setHeard] = useState(false);

  useEffect(() => dialog.current?.showModal(), []);

  useEffect(() => {
    if (mic.status !== "on") return;
    const timer = setInterval(() => {
      setLevels((before) => [...before, meter.level].slice(-BARS));
      setHeard(meter.heardInAnswer);
    }, 90);
    return () => {
      clearInterval(timer);
      setLevels([]);
      setHeard(false);
    };
  }, [mic.status, meter]);

  const micReady = mic.status === "on" && heard;
  const cameraReady = !plan.camera || camera.status === "on";

  return (
    <dialog
      ref={dialog}
      className="check"
      aria-labelledby="check-title"
      onCancel={(event) => {
        event.preventDefault();
        onCancel();
      }}
    >
      <div className="check-head">
        <p className="eyebrow">Before the door opens</p>
        <h2 className="display" id="check-title">
          Mic &amp; Camera Check
        </h2>
        <p>
          One-on-One Interview · {plan.topic} · {plan.interviewer.name} ·{" "}
          <span className="mono">{plan.settings.limitMinutes} min</span>
        </p>
      </div>

      <div className="check-privacy">
        <span aria-hidden="true">🔒</span>
        <p>
          Your microphone and camera are used only to hear and see you during practice.{" "}
          <strong>
            Audio and video are processed locally in your browser and are never stored or
            uploaded.
          </strong>
        </p>
      </div>

      <div className="check-cards">
        <section className="check-card" aria-labelledby="check-camera">
          <div className="check-card-head">
            <h3 id="check-camera">Camera Check</h3>
            {camera.status === "on" && <span className="ok-pill">✓ Camera On</span>}
          </div>
          <div className="check-view">
            {camera.stream ? (
              <>
                <SelfView stream={camera.stream} />
                <span className="view-label">You · self-view</span>
              </>
            ) : (
              <p>
                {plan.camera
                  ? camera.status === "asking"
                    ? "Waiting for your camera…"
                    : camera.status === "failed"
                      ? "No camera picture"
                      : "Your camera preview will show here"
                  : "Camera off (Audio Only)"}
              </p>
            )}
          </div>
          {camera.status === "on" && (
            <DeviceSelect
              label="Camera"
              kind="videoinput"
              devices={devices}
              value={camera.deviceId}
              onChange={devices.openCamera}
            />
          )}
          <p className="check-help" role="status">
            {camera.problem
              ? `${PROBLEMS[camera.problem]("camera")}${mic.status === "on" ? " You can continue with audio only." : ""}`
              : plan.camera
                ? "This is a preview for you only. Your camera is not analysed."
                : "You chose Audio Only on the setup screen."}
          </p>
        </section>

        <section className="check-card" aria-labelledby="check-mic">
          <div className="check-card-head">
            <h3 id="check-mic">Microphone Check</h3>
            {micReady && <span className="ok-pill">✓ Mic Ready</span>}
          </div>

          {mic.status === "on" ? (
            <>
              <p className="check-prompt">
                Say: <em>“Testing my microphone for SpeakMaster.”</em>
              </p>
              <DeviceSelect
                label="Microphone"
                kind="audioinput"
                devices={devices}
                value={mic.deviceId}
                onChange={onChooseMic}
              />
              <Level levels={levels} />
              <p className="check-help" role="status">
                {micReady
                  ? "Your browser can hear you."
                  : "Speak now. This check passes once your browser hears your voice."}
              </p>
              {interview && <ModelStatus interview={interview} />}
            </>
          ) : (
            <>
              <p className="check-why">
                We need the mic so your speech can be measured and your words written down. All of
                it happens in this browser.
              </p>
              <p className="check-why">
                The first time, your browser downloads a large speech model from Hugging Face, so
                use a connection that can take it. Your audio is never sent.
              </p>
              {mic.problem && (
                <p className="note note-error" role="alert">
                  {PROBLEMS[mic.problem]("microphone")} The check has not passed.
                </p>
              )}
              <button
                type="button"
                className="btn btn-primary btn-wide"
                disabled={mic.status === "asking"}
                onClick={onAllow}
              >
                {mic.status === "asking"
                  ? "Waiting for your answer…"
                  : mic.problem
                    ? "Try Again"
                    : plan.camera
                      ? "Allow Mic & Camera"
                      : "Allow Microphone"}
              </button>
            </>
          )}
        </section>
      </div>

      <div className="check-foot">
        <button type="button" className="btn btn-ghost" onClick={onCancel}>
          Cancel
        </button>
        <div>
          {plan.camera && (
            <button
              type="button"
              className="btn btn-secondary"
              disabled={!micReady}
              onClick={() => {
                devices.closeCamera();
                onContinue();
              }}
            >
              Continue with Audio Only
            </button>
          )}
          <button
            type="button"
            className="btn btn-primary"
            disabled={!micReady || !cameraReady}
            onClick={onContinue}
          >
            Open Door &amp; Begin Session <Arrow />
          </button>
        </div>
      </div>
    </dialog>
  );
}

function DeviceSelect({
  label,
  kind,
  devices,
  value,
  onChange,
}: {
  label: string;
  kind: MediaDeviceKind;
  devices: Devices;
  value: string;
  onChange: (deviceId: string) => void;
}) {
  const options = devices.available.filter((device) => device.kind === kind);
  return (
    <select
      className="select"
      aria-label={label}
      value={value}
      onChange={(event) => onChange(event.target.value)}
    >
      {options.length === 0 && <option value={value}>Default {label}</option>}
      {options.map((device, index) => (
        <option key={device.deviceId} value={device.deviceId}>
          {device.label || `${label} ${index + 1}`}
        </option>
      ))}
    </select>
  );
}

/** The last second and a half as bars, with the current level below. */
function Level({ levels }: { levels: readonly number[] }) {
  const now = levels.at(-1) ?? 0;
  return (
    <div className="level">
      <span id="level-label">Input level</span>
      <div className="level-bars" aria-hidden="true">
        {Array.from({ length: BARS }, (_, index) => {
          const level = levels[index - BARS + levels.length] ?? 0;
          return <i key={index} data-on={level > 12} style={{ height: `${10 + level * 0.9}%` }} />;
        })}
      </div>
      <div
        className="level-track"
        role="meter"
        aria-labelledby="level-label"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(now)}
      >
        <i style={{ width: `${now}%` }} />
      </div>
      <div className="level-scale" aria-hidden="true">
        <span>Quiet</span>
        <span>Good</span>
        <span>Loud</span>
      </div>
    </div>
  );
}

function ModelStatus({ interview }: { interview: Interview }) {
  const { transcriber } = useSyncExternalStore(interview.subscribe, interview.view, interview.view);
  const words = {
    loading: `Speech model: ${Math.floor(transcriber.progress * 100)}% downloaded. You can begin now, and your words are written once it is ready.`,
    ready: "Speech model ready. Your words will be written as you speak.",
    failed:
      "The speech model could not load, so your words cannot be written for you. Your speech is still measured, and you can type the transcript afterwards.",
  };
  return <p className="check-model">{words[transcriber.status]}</p>;
}
