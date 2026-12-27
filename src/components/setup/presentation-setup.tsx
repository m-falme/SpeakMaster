"use client";

import { useId, useState } from "react";
import { PageHead } from "@/components/page-head";
import { fieldSummary, type FieldChoice } from "@/lib/fields";
import {
  AUDIENCE_MIX,
  PRESENTATION_TIME,
  PRESENTATIONS,
  type Difficulty,
  type PresentationKind,
} from "@/lib/rooms";
import { cameraSummary, summaryLine } from "@/lib/summary";
import {
  ActionBar,
  CameraPart,
  DifficultyPart,
  OnOff,
  Part,
  SlidesPart,
  TimePart,
} from "./controls";
import { FieldPicker } from "./field-picker";

const BACK = { href: "/lobby/presentations", label: "Change Presentation Mode" };

const MODES = [
  {
    kind: "online",
    name: "Online",
    about:
      "A video call, like Zoom or Meet: your shared slides on screen and a grid of listeners. Looking into the camera reads as looking at them.",
    selected:
      "You will see a video-conferencing layout, with your slides on the left and a vertical gallery of listener tiles on the right. Hand tracking is relaxed, because hands are often below the webcam.",
  },
  {
    kind: "in-person",
    name: "In-Person / Normal",
    about:
      "A classroom or seminar room: you stand at the front and look out at seated attendees. An optional projection screen shows your slides beside you.",
    selected:
      "You will see the room from the lectern, looking out at seated attendees, with your slides on a side projection screen. Looking around the audience is normal and is not penalised.",
  },
] as const;

const STARTING_FIELD: Record<"room" | "speech", FieldChoice> = {
  room: {
    mode: "browse",
    path: { area: "Business", branch: "Finance", specialism: "Mobile Money" },
  },
  speech: {
    mode: "browse",
    path: {
      area: "Social Sciences",
      branch: "Leadership",
      specialism: "Youth & Community Service",
    },
  },
};

export function PresentationSetup({ initialKind }: { initialKind: PresentationKind }) {
  const [kind, setKind] = useState(initialKind);
  const presentation = PRESENTATIONS[kind];
  const speech = kind === "public-speaking";

  const [slides, setSlides] = useState(presentation.slidesByDefault);
  const [field, setField] = useState(STARTING_FIELD[speech ? "speech" : "room"]);
  const [difficulty, setDifficulty] = useState<Difficulty>("Medium");
  const [minutes, setMinutes] = useState(PRESENTATION_TIME.initial);
  const [camera, setCamera] = useState(true);
  const [questions, setQuestions] = useState(true);
  const [tried, setTried] = useState(false);
  const topic = fieldSummary(field);

  function switchMode(next: PresentationKind) {
    setKind(next);
    // Keeps the address and breadcrumb right without losing other choices.
    window.history.replaceState(null, "", `/setup/presentations/${next}`);
  }

  const topicPart = (
    <Part
      title={speech ? "1. Topic" : "3. Topic"}
      required
      hint="Required · shapes the audience and the talk"
    >
      <FieldPicker
        choice={field}
        onChange={setField}
        label="Topic"
        placeholder="Type your topic in plain text"
        invalid={tried && !topic}
      />
      <p className="help">
        Or type your own topic in plain text, e.g. “How M-Pesa changed student budgeting”.
      </p>
    </Part>
  );

  return (
    <div className="setup">
      <PageHead
        back={BACK}
        title={speech ? "Configure Public Speaking" : "Configure Presentation Room"}
        aside={
          <span className="step-pill mono">
            Room 03 · {speech ? "Public speaking" : "Presentation"} setup
          </span>
        }
      >
        {speech
          ? "Set your speech topic, difficulty, optional slides and time. Next: a quick local mic & camera check."
          : "Choose Online or In-Person, set your topic, slides and time. Next: a quick local mic & camera check."}
      </PageHead>

      <div className="setup-grid">
        <section className="panel stack">
          {speech ? topicPart : <ModePart kind={kind} onChange={switchMode} />}
          <SlidesPart
            title="2. Presentation Slides"
            onTitle="Use Slides (Upload PDF / Share Screen)"
            onAbout={presentation.slidesOn}
            offAbout={presentation.slidesOff}
            value={slides}
            onChange={setSlides}
          />
          {!speech && topicPart}
          <Part title="Audience Mix" hint="Unnamed listeners · personalities, not names">
            <div className="audience">
              <span className="audience-heads" aria-hidden="true">
                <i />
                <i />
                <i />
                <i />
                <i />
              </span>
              {presentation.audience}
            </div>
            <ul className="audience-mix">
              {AUDIENCE_MIX.map(({ count, name, about }) => (
                <li key={name}>
                  <span className="mono">{count} LISTENERS</span>
                  <b>{name}</b>
                  {about}
                </li>
              ))}
            </ul>
          </Part>
          {speech && (
            <p className="note">
              <span aria-hidden="true">◉ </span>
              <b>No interruptions and no Q&amp;A.</b> Nobody raises a hand or interrupts during a
              speech, and a normal speech has no Q&amp;A at the end. The audience responds only
              through reactions.
            </p>
          )}
        </section>

        <section className="panel stack">
          <DifficultyPart
            title="Difficulty Level"
            hint="Separate from audience personality"
            help={
              speech
                ? "Controls how easily the audience loses interest and how strict it is."
                : "Controls how demanding the audience and any follow-up questions are."
            }
            value={difficulty}
            onChange={setDifficulty}
          />
          <TimePart
            title="Time Limit"
            limit={PRESENTATION_TIME}
            value={minutes}
            onChange={setMinutes}
          />
          <CameraPart onAbout={presentation.camera} value={camera} onChange={setCamera} />
          {!speech && (
            <Part title="Q&A After the Presentation" hint="Optional">
              <OnOff
                on={{
                  title: "Q&A On",
                  about: "Listeners may raise hands and ask questions only after you finish",
                }}
                off={{
                  title: "No Q&A",
                  about: "The session ends when your presentation ends",
                }}
                value={questions}
                onChange={setQuestions}
              />
            </Part>
          )}
        </section>
      </div>

      <ActionBar
        back={BACK}
        feature="otherRooms"
        ready={Boolean(topic)}
        missing="Add your topic first."
        onMissing={() => setTried(true)}
        summary={summaryLine([
          presentation.summaryName,
          topic || "No topic yet",
          difficulty,
          `${minutes} min`,
          slides ? "Slides" : "No Slides",
          !speech && questions ? "Q&A after" : "No Q&A",
          cameraSummary(camera),
        ])}
      />
    </div>
  );
}

function ModePart({
  kind,
  onChange,
}: {
  kind: PresentationKind;
  onChange: (kind: PresentationKind) => void;
}) {
  const name = useId();
  const selected = MODES.find((mode) => mode.kind === kind);
  return (
    <Part title="1. Presentation Mode" hint="One Presentation Room · choose how you deliver">
      <div className="toggles">
        {MODES.map((mode) => (
          <label key={mode.kind} className="toggle mode-card">
            <input
              type="radio"
              className="choice-input"
              name={name}
              checked={mode.kind === kind}
              onChange={() => onChange(mode.kind)}
            />
            <b>{mode.name}</b>
            {mode.about}
          </label>
        ))}
      </div>
      <p className="note note-gap">
        <b>{kind === "online" ? "Online" : "In-Person"} selected:</b> {selected?.selected}
      </p>
    </Part>
  );
}
