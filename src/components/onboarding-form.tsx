"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { saveOnboarding } from "@/app/actions";
import { Arrow } from "@/components/arrow";
import { fieldOptions } from "@/lib/fields";
import { CAREER_STAGES, FIRST_ROOMS, MAX_FIELD_LENGTH } from "@/lib/profile";

type Exit = "/learning-path/baseline" | "/lobby";
const OTHER = "other";

export function OnboardingForm() {
  const router = useRouter();
  const [saving, startSaving] = useTransition();
  const [option, setOption] = useState("");
  const [typed, setTyped] = useState("");
  const [stage, setStage] = useState("");
  const [room, setRoom] = useState("");
  const [problem, setProblem] = useState<{ message: string; continueTo?: Exit } | null>(null);

  const field = (option === OTHER ? typed : option).trim();

  function leave(exit: Exit) {
    if (exit !== "/lobby" && (!field || !stage)) {
      setProblem({ message: "Choose your field and your current stage first, or skip to the Lobby." });
      return;
    }
    if (!field && !stage && !room) {
      router.push(exit);
      return;
    }
    setProblem(null);
    startSaving(async () => {
      try {
        const result = await saveOnboarding({ field, stage, room });
        if (result.saved) router.push(exit);
        else setProblem({ message: result.message, continueTo: exit });
      } catch {
        setProblem({
          message: "Your choices could not be saved. Check your connection and try again.",
          continueTo: exit,
        });
      }
    });
  }

  return (
    <>
      <div className="question">
        <label className="question-label" htmlFor="field">
          <span className="mono">01</span> Your Field / Occupation
        </label>
        <select
          id="field"
          className="select"
          value={option}
          onChange={(event) => setOption(event.target.value)}
        >
          <option value="">Choose your field</option>
          {fieldOptions().map((name) => (
            <option key={name}>{name}</option>
          ))}
          <option value={OTHER}>Other (type freely)</option>
        </select>
        {option === OTHER && (
          <input
            className="input"
            aria-label="Type your field or occupation"
            placeholder="Type your field or occupation"
            maxLength={MAX_FIELD_LENGTH}
            autoFocus
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
          />
        )}
      </div>

      <fieldset className="question" aria-labelledby="stage-label">
        <div className="question-label" id="stage-label">
          <span className="mono">02</span> Current Stage
        </div>
        <div className="stage-grid">
          {CAREER_STAGES.map(({ id, name, about }) => (
            <label key={id} className="stage-card">
              <input
                type="radio"
                name="stage"
                className="choice-input"
                checked={stage === id}
                onChange={() => setStage(id)}
              />
              <b>{name}</b>
              <span>{about}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="question" aria-labelledby="room-label">
        <div className="question-label" id="room-label">
          <span className="mono">03</span> What Room Matters Most First? <small>Optional</small>
        </div>
        <div className="room-pills">
          {FIRST_ROOMS.map(({ id, name }) => (
            <label key={id} className="pill">
              <input
                type="radio"
                name="room"
                className="choice-input"
                checked={room === id}
                onChange={() => setRoom(id)}
              />
              {name}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="exits">
        <button
          type="button"
          className="exit exit-primary"
          disabled={saving}
          onClick={() => leave("/learning-path/baseline")}
        >
          <span className="recommended">Recommended</span>
          <b>Start 5-Minute Baseline Assessment <Arrow /></b>
          <span>Builds your personal Learning Path</span>
        </button>
        <button type="button" className="exit" disabled={saving} onClick={() => leave("/lobby")}>
          <b>Skip to the Lobby</b>
          <span>Go straight to the five doors</span>
        </button>
      </div>

      <div role="alert">
        {problem && (
          <p className="note note-local">
            {problem.message}{" "}
            {problem.continueTo && (
              <Link className="text-link" href={problem.continueTo}>
                Continue without saving <Arrow />
              </Link>
            )}
          </p>
        )}
      </div>
    </>
  );
}
