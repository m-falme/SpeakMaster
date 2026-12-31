"use client";

import Link from "next/link";
import { useId, type CSSProperties } from "react";
import { Arrow } from "@/components/arrow";
import { useNotice } from "@/components/notice";
import { notBuiltYet } from "@/lib/later";
import { DIFFICULTIES, type Difficulty, type TimeLimit } from "@/lib/rooms";

/** One titled group of controls on a setup screen. */
export function Part({
  title,
  required = false,
  hint,
  value,
  large = false,
  children,
}: {
  title: string;
  required?: boolean;
  hint?: string;
  value?: string;
  large?: boolean;
  children: React.ReactNode;
}) {
  const id = useId();
  return (
    <fieldset aria-labelledby={id}>
      <div className={large ? "part-head part-head-large" : "part-head"}>
        <h2 id={id}>
          {title}
          {required && <span className="required"> *</span>}
        </h2>
        {hint && <span className="hint">{hint}</span>}
        {value && <span className="mono">{value}</span>}
      </div>
      {children}
    </fieldset>
  );
}

export function Pills<Value extends string | number>({
  options,
  value,
  onChange,
}: {
  options: readonly { value: Value; label: string }[];
  value: Value;
  onChange: (value: Value) => void;
}) {
  const name = useId();
  return (
    <div className="pills">
      {options.map((option) => (
        <label key={option.value} className="pill">
          <input
            type="radio"
            className="choice-input"
            name={name}
            checked={option.value === value}
            onChange={() => onChange(option.value)}
          />
          {option.label}
        </label>
      ))}
    </div>
  );
}

export function DifficultyPart({
  title,
  hint = "Separate from personality",
  help,
  value,
  onChange,
}: {
  title: string;
  hint?: string;
  help?: string;
  value: Difficulty;
  onChange: (value: Difficulty) => void;
}) {
  return (
    <Part title={title} hint={hint}>
      <Pills
        options={DIFFICULTIES.map((level) => ({ value: level, label: level }))}
        value={value}
        onChange={onChange}
      />
      {help && <p className="help">{help}</p>}
    </Part>
  );
}

export function TimePart({
  title,
  limit,
  value,
  detail,
  help = true,
  onChange,
}: {
  title: string;
  limit: TimeLimit;
  value: number;
  /** Extra wording after the minutes, such as how the time is split. */
  detail?: string;
  help?: boolean;
  onChange: (minutes: number) => void;
}) {
  const { min, max, middle } = limit;
  const filled = `${((value - min) / (max - min)) * 100}%`;

  return (
    <Part title={title} value={`${value} min${detail ? ` ${detail}` : ""}`}>
      <input
        type="range"
        className="slider"
        style={{ "--filled": filled } as CSSProperties}
        aria-label="Time limit in minutes"
        aria-valuetext={`${value} minutes`}
        min={min}
        max={max}
        value={value}
        onChange={(event) => onChange(event.target.valueAsNumber)}
      />
      <div className="slider-scale mono" aria-hidden="true">
        <span>{min} min</span>
        <span>{middle}</span>
        <span>{max} min max</span>
      </div>
      {help && (
        <p className="help">
          Cannot go above {max} min. Overruns are noted gently, never cut off.
        </p>
      )}
    </Part>
  );
}

type Option = { title: string; about: string };

/** Two side-by-side cards for an on/off choice. */
export function OnOff({
  on,
  off,
  value,
  onChange,
}: {
  on: Option;
  off: Option;
  value: boolean;
  onChange: (value: boolean) => void;
}) {
  const name = useId();
  return (
    <div className="toggles">
      {[
        { option: on, chosen: true },
        { option: off, chosen: false },
      ].map(({ option, chosen }) => (
        <label key={option.title} className="toggle">
          <input
            type="radio"
            className="choice-input"
            name={name}
            checked={value === chosen}
            onChange={() => onChange(chosen)}
          />
          <b>{option.title}</b>
          {option.about}
        </label>
      ))}
    </div>
  );
}

export function CameraPart({
  title = "Camera / Visual Notes (MediaPipe)",
  hint = "Processed locally · Raw video never stored",
  onTitle = "Camera On (Local Framing Notes)",
  onAbout = "Eye line and posture only — never emotion",
  offAbout = "Speech measurements without webcam",
  value,
  onChange,
}: {
  title?: string;
  hint?: string;
  onTitle?: string;
  onAbout?: string;
  offAbout?: string;
  value: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <Part title={title} hint={hint}>
      <OnOff
        on={{ title: onTitle, about: onAbout }}
        off={{ title: "Off (Audio Only)", about: offAbout }}
        value={value}
        onChange={onChange}
      />
    </Part>
  );
}

/** The choice is real. Adding the PDF itself arrives with slide support. */
export function SlidesPart({
  title,
  hint = "Optional",
  onTitle = "Use Slides (Upload PDF)",
  onAbout,
  offAbout,
  value,
  onChange,
}: {
  title: string;
  hint?: string;
  onTitle?: string;
  onAbout: string;
  offAbout: string;
  value: boolean;
  onChange: (value: boolean) => void;
}) {
  const notify = useNotice();
  return (
    <Part title={title} hint={hint}>
      <OnOff
        on={{ title: onTitle, about: onAbout }}
        off={{ title: "No Slides", about: offAbout }}
        value={value}
        onChange={onChange}
      />
      {value && (
        <div className="file-row">
          <span className="file-icon" aria-hidden="true">
            PDF
          </span>
          <div>
            <b>No PDF added yet</b>
            Saved in this browser only
          </div>
          <button type="button" className="mini-btn" onClick={() => notify(notBuiltYet("slides"))}>
            Choose PDF
          </button>
        </div>
      )}
    </Part>
  );
}

export function ActionBar({
  back,
  summary,
  ready,
  missing,
  onEnter,
  onMissing,
}: {
  back: { href: string; label: string };
  summary: string;
  /** False while the one required answer is still empty. */
  ready: boolean;
  missing: string;
  /** Opens the mic check. Left out by rooms that are not built yet. */
  onEnter?: () => void;
  onMissing: () => void;
}) {
  const notify = useNotice();

  function checkMic() {
    if (!ready) {
      onMissing();
      notify(missing);
    } else if (onEnter) onEnter();
    else notify(notBuiltYet("otherRooms"));
  }

  return (
    <div className="action-bar">
      <p>
        <strong>{onEnter ? "Ready to check:" : "Room coming soon:"}</strong>{" "}
        {/* Splitting on a captured group puts the minutes at the odd places. */}
        {summary.split(/(\d+ min)/).map((text, index) =>
          index % 2 ? (
            <span key={index} className="mono">
              {text}
            </span>
          ) : (
            text
          ),
        )}
      </p>
      <div className="action-buttons">
        <Link className="btn btn-secondary" href={back.href}>
          <Arrow back /> {back.label}
        </Link>
        <button type="button" className="btn btn-primary" onClick={checkMic}>
          Check Mic &amp; Enter Room <Arrow />
        </button>
      </div>
    </div>
  );
}
