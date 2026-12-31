"use client";

import { useId, useState } from "react";
import { useNotice } from "@/components/notice";
import { PageHead } from "@/components/page-head";
import { choiceFromProfile, fieldSummary, type FieldChoice } from "@/lib/fields";
import { notBuiltYet, ROOM_COMING_SOON } from "@/lib/later";
import {
  COMMITTEE_AREAS,
  CUSTOM_PANEL_KINDS,
  FOURTH_PANELLIST,
  PANELS,
  type Difficulty,
  type PanelFormat,
} from "@/lib/rooms";
import { cameraSummary, slidesAndCamera, summaryLine } from "@/lib/summary";
import {
  ActionBar,
  CameraPart,
  DifficultyPart,
  Part,
  Pills,
  SlidesPart,
  TimePart,
} from "./controls";
import { FieldPicker } from "./field-picker";
import { CvAndJobDescription } from "./interview-setup";
import { LocalText, LocalTextNote } from "./local-text";
import { People } from "./people";
import { useSeats } from "./use-seats";

const BACK = { href: "/lobby/panels", label: "Change Panel Format" };
const BACKEND = { area: "Software Engineering", branch: "Backend Engineering", specialism: "" };

/** Each format opens on the field shown on its own screen. */
function startingField(format: PanelFormat, profileField: string | null): FieldChoice {
  switch (format) {
    case "hackathon":
      return {
        mode: "browse",
        path: {
          area: "Software Engineering",
          branch: "FinTech & Payments",
          specialism: "M-Pesa / Chama APIs",
        },
      };
    case "thesis":
      return {
        mode: "browse",
        path: {
          area: "Computing",
          branch: "Software Engineering",
          specialism: "Final-Year Project",
        },
      };
    case "job":
      return choiceFromProfile(profileField, BACKEND);
    default:
      return { mode: "type", path: BACKEND, text: "" };
  }
}

export function PanelSetup({
  format,
  scope,
  profileField,
}: {
  format: PanelFormat;
  scope: string;
  profileField: string | null;
}) {
  const panel = PANELS[format];
  const noun = panel.people.toLowerCase();
  const seats = useSeats({
    people: format === "custom" ? [...panel.members, FOURTH_PANELLIST] : panel.members,
    rules: {
      min: panel.minMembers,
      max: panel.maxMembers,
      initial: 3,
      chairId: panel.chairId,
    },
    noun,
  });

  const [field, setField] = useState(() => startingField(format, profileField));
  const [description, setDescription] = useState("");
  const [kind, setKind] = useState<string>(CUSTOM_PANEL_KINDS[0]);
  const [slides, setSlides] = useState(format === "hackathon" || format === "thesis");
  const [difficulty, setDifficulty] = useState<Difficulty>(panel.difficulty);
  const [minutes, setMinutes] = useState(panel.time.initial);
  const [camera, setCamera] = useState(true);
  const [tried, setTried] = useState(false);

  const hasSlides = format === "hackathon" || format === "thesis" || format === "custom";
  const topic = format === "custom" ? description.trim() : fieldSummary(field);
  const missingTopic = tried && !topic;
  const count = seats.selected.length;
  const chair = panel.members.find(({ id }) => id === panel.chairId);

  // The fourth seat appears only when four panellists are chosen.
  const people =
    format === "custom" && seats.selected.includes(FOURTH_PANELLIST.id)
      ? [...panel.members, FOURTH_PANELLIST]
      : panel.members;

  const slidesPart = (title: string) => (
    <SlidesPart
      title={title}
      hint="Optional · slides split the room view when on"
      onAbout="Slides split the room view"
      offAbout={`${format === "hackathon" ? "Judges" : panel.people} fill the full width`}
      value={slides}
      onChange={setSlides}
    />
  );

  // Hackathon, thesis, and scholarship have three parts before difficulty.
  const nextNumber = format === "job" ? 3 : 4;

  return (
    <div className="setup">
      <PageHead
        back={BACK}
        title={`Configure ${panel.name}`}
        aside={<span className="step-pill mono">Room 02 · Panel setup</span>}
      >
        {panel.intro} {ROOM_COMING_SOON}
      </PageHead>

      <section className="panel">
        <Part
          large
          title={`${panel.chooseTitle} · ${seats.surprised ? "picked for you" : `${count} selected`}`}
          hint={panel.chooseHint}
        >
          <People
            choose="several"
            people={people}
            selected={seats.selected}
            chair={{ id: panel.chairId, badge: "Panel chair" }}
            surprise={{ tag: "Balanced mix", about: panel.surpriseAbout }}
            surprised={seats.surprised}
            onSurprise={seats.setSurprised}
            onPick={seats.pick}
          />
        </Part>
      </section>

      <div className="setup-grid">
        <section className="panel stack">
          {format === "custom" ? (
            <CustomPanel
              description={description}
              onDescription={setDescription}
              kind={kind}
              onKind={setKind}
              invalid={missingTopic}
            />
          ) : (
            <Part
              required
              title={
                format === "job"
                  ? "1. Field / Role"
                  : format === "scholarship"
                    ? "1. Scholarship / Fellowship"
                    : "1. Field / Topic"
              }
              hint={
                format === "scholarship"
                  ? "Required · type it freely or pick a field"
                  : "Required · shapes the questions"
              }
            >
              <FieldPicker
                choice={field}
                onChange={setField}
                label={format === "scholarship" ? "Scholarship or fellowship" : "Field or topic"}
                placeholder={
                  format === "scholarship"
                    ? "For example: Mastercard Foundation Scholars Program — undergraduate scholarship interview"
                    : "Type your field or topic"
                }
                invalid={missingTopic}
              />
            </Part>
          )}

          {format === "hackathon" && (
            <Part
              title="2. Saved Project for Gap Analysis"
              hint="Optional · powers the “explained vs missed” report"
            >
              <SavedProject canCreate about="Problem, solution, how it works, traction" />
              <p className="note note-local note-gap">
                Saved in this browser only (local storage). It will not appear on another device or
                if browser data is cleared.
              </p>
              <p className="note note-gap">
                <span aria-hidden="true">◉ </span>During the live pitch and Q&amp;A, the judges
                behave as if they know nothing about your project. They react only to what you say
                out loud. Your saved description is used only afterwards, for the gap analysis.
              </p>
            </Part>
          )}
          {format === "thesis" && (
            <Part
              title="2. Project Summary"
              hint="Optional · helps examiners ask about your actual work"
            >
              <SavedProject about="Problem, objectives, methodology, implementation" />
            </Part>
          )}
          {format === "job" && (
            <>
              <Part
                title="2. CV & Job Description"
                hint="Optional · grounds questions in your background"
              >
                <CvAndJobDescription scope={scope} />
              </Part>
              <p className="note">
                <span aria-hidden="true">◉ </span>This is a panel: 2–3 interviewers sit across from
                you and take turns asking questions. For a single interviewer, use the Interviews
                door.
              </p>
            </>
          )}
          {format === "scholarship" && (
            <>
              <Part
                title="2. What the Committee Assesses"
                hint="Questions are drawn from these four areas"
              >
                <div className="areas">
                  {COMMITTEE_AREAS.map(({ name, about }) => (
                    <div key={name} className="toggle toggle-on">
                      <b>{name}</b>
                      {about}
                    </div>
                  ))}
                </div>
              </Part>
              <Part title="3. Personal Statement or CV" hint="Optional">
                <LocalText
                  scope={scope}
                  kind="personal-statement"
                  title="Personal Statement or CV"
                  placeholder="Paste your personal statement or CV here"
                />
                <LocalTextNote />
              </Part>
            </>
          )}
          {format === "custom" && (
            <Part title="2. Number of Panellists" hint="Between 2 and 4">
              <Pills
                options={[2, 3, 4].map((seated) => ({
                  value: seated,
                  label: `${seated} panellists`,
                }))}
                value={count}
                onChange={seats.resize}
              />
            </Part>
          )}
          {hasSlides && slidesPart(format === "thesis" ? "3. Defence Slides" : "3. Presentation Slides")}
        </section>

        <section className="panel stack">
          <DifficultyPart
            title={`${nextNumber}. Difficulty Level`}
            help={panel.difficultyNote}
            value={difficulty}
            onChange={setDifficulty}
          />
          <TimePart
            title={`${nextNumber + 1}. Time Limit`}
            limit={panel.time}
            value={minutes}
            detail={format === "hackathon" && minutes === 5 ? "(3m pitch + 2m Q&A)" : undefined}
            help={format === "hackathon"}
            onChange={setMinutes}
          />
          <CameraPart value={camera} onChange={setCamera} />
        </section>
      </div>

      <ActionBar
        back={BACK}
        ready={Boolean(topic)}
        missing={format === "custom" ? "Describe your panel first." : "Add your field or topic first."}
        onMissing={() => setTried(true)}
        summary={summaryLine([
          panel.summaryName,
          format === "custom" && kind,
          seats.surprised ? `Surprise ${noun}` : `${count} ${panel.people}`,
          !seats.surprised && `Chair: ${chair?.name}`,
          difficulty,
          `${minutes} min`,
          hasSlides ? slidesAndCamera(slides, camera) : cameraSummary(camera),
        ])}
      />
    </div>
  );
}

function CustomPanel({
  description,
  onDescription,
  kind,
  onKind,
  invalid,
}: {
  description: string;
  onDescription: (text: string) => void;
  kind: string;
  onKind: (kind: string) => void;
  invalid: boolean;
}) {
  const name = useId();
  return (
    <Part title="1. Describe Your Panel" required hint="Required · any real panel situation">
      <textarea
        className="text-area"
        rows={3}
        maxLength={1000}
        aria-label="Describe your panel"
        aria-invalid={invalid}
        placeholder="For example: I am presenting a proposal for a community coding club for secondary school students, and the committee decides whether to fund it."
        value={description}
        onChange={(event) => onDescription(event.target.value)}
      />
      <div className="kind-chips">
        {CUSTOM_PANEL_KINDS.map((option) => (
          <label key={option} className={option === kind ? "tone tone-friendly" : "tone"}>
            <input
              type="radio"
              className="choice-input"
              name={name}
              checked={option === kind}
              onChange={() => onKind(option)}
            />
            {option}
          </label>
        ))}
      </div>
    </Part>
  );
}

function SavedProject({ about, canCreate = false }: { about: string; canCreate?: boolean }) {
  const notify = useNotice();
  const explain = () => notify(notBuiltYet("projects"));
  return (
    <div className="project-row">
      <span className="project-icon" aria-hidden="true">
        ▤
      </span>
      <div>
        <b>No saved project yet</b>
        {about}
      </div>
      <button type="button" className="mini-btn" onClick={explain}>
        Edit
      </button>
      {canCreate && (
        <button type="button" className="mini-btn" onClick={explain}>
          + New Project
        </button>
      )}
    </div>
  );
}
