"use client";

import { useState } from "react";
import { PageHead } from "@/components/page-head";
import { fieldSummary, type FieldChoice } from "@/lib/fields";
import { ROOM_COMING_SOON } from "@/lib/later";
import {
  BOARD_CHAIR_ID,
  BOARD_ROLES,
  BOARD_SCENARIO,
  BOARD_TIME,
  DIRECTORS,
  type BoardRole,
  type Difficulty,
} from "@/lib/rooms";
import { cameraSummary, summaryLine } from "@/lib/summary";
import {
  ActionBar,
  CameraPart,
  DifficultyPart,
  Part,
  SlidesPart,
  TimePart,
} from "./controls";
import { FieldPicker } from "./field-picker";
import { People } from "./people";
import { useSeats } from "./use-seats";

const BACK = { href: "/lobby/boardroom", label: "Change Boardroom Role" };
const [AREA, BRANCH, SPECIALISM] = BOARD_SCENARIO.path;

export function BoardroomSetup({ role }: { role: BoardRole }) {
  const { name, intro, bannerTitle, banner } = BOARD_ROLES[role];
  // James chairs the meeting unless the user does.
  const chairId = role === "chair" ? undefined : BOARD_CHAIR_ID;
  const directors = DIRECTORS.map((director) =>
    director.id === chairId
      ? { ...director, role: `${director.role} · chairs this meeting` }
      : director,
  );
  const seats = useSeats({
    people: directors,
    rules: { min: 3, max: 4, initial: 4, chairId },
    noun: "directors",
  });

  const [field, setField] = useState<FieldChoice>({
    mode: "browse",
    path: { area: AREA, branch: BRANCH, specialism: SPECIALISM },
  });
  const [matter, setMatter] = useState<string>(BOARD_SCENARIO.topic);
  const [slides, setSlides] = useState(true);
  const [difficulty, setDifficulty] = useState<Difficulty>("Medium");
  const [minutes, setMinutes] = useState(BOARD_TIME.initial);
  const [camera, setCamera] = useState(true);
  const [tried, setTried] = useState(false);

  // The written agenda belongs to one practice meeting only.
  const usesScenario =
    field.mode === "browse" &&
    field.path.branch === BRANCH &&
    field.path.specialism === SPECIALISM;
  const topic = fieldSummary(field);
  const ready = usesScenario ? Boolean(matter.trim()) : Boolean(topic);

  return (
    <div className="setup">
      <PageHead
        back={BACK}
        title={`Configure Boardroom · ${name}`}
        aside={<span className="step-pill mono">Room 04 · Boardroom setup</span>}
      >
        {intro} {ROOM_COMING_SOON}
      </PageHead>

      <div className="role-banner">
        <p>
          <b>{bannerTitle}</b> {banner}
        </p>
        <span className="mono">15 min default · 30 min max</span>
      </div>

      <section className="panel">
        <Part
          large
          title={`Board directors at the table · ${
            seats.surprised ? "picked for you" : `${seats.selected.length} named directors`
          }`}
          hint="Personalities separate from difficulty · Surprise Me picks the board for you"
        >
          <People
            choose="several"
            layout="board"
            people={directors}
            selected={seats.selected}
            chair={chairId ? { id: chairId, badge: "Meeting chair" } : undefined}
            surprise={{
              tag: "Balanced board",
              about: "A balanced set of 3–4 named directors is chosen for you.",
            }}
            surprised={seats.surprised}
            onSurprise={seats.setSurprised}
            onPick={seats.pick}
          />
        </Part>
      </section>

      <div className="setup-grid">
        <section className="panel stack">
          <Part
            title="1. Meeting Topic / Agenda"
            required
            hint="Required · company or organisational matter"
          >
            <FieldPicker
              choice={field}
              onChange={setField}
              label="Meeting topic"
              placeholder="Describe your own company situation in plain text"
              invalid={tried && !topic}
            />
            {usesScenario && (
              <>
                <textarea
                  className="text-area"
                  rows={1}
                  maxLength={500}
                  aria-label="The matter before the board"
                  aria-invalid={tried && !matter.trim()}
                  value={matter}
                  onChange={(event) => setMatter(event.target.value)}
                />
                <ul className="agenda">
                  {BOARD_SCENARIO.agenda.map(({ kind, text }) => (
                    <li key={text}>
                      <span className={`agenda-tag mono agenda-${kind.toLowerCase()}`}>{kind}</span>
                      {text}
                    </li>
                  ))}
                </ul>
              </>
            )}
            <p className="help">Or describe your own company situation in plain text.</p>
          </Part>

          {role === "presenter" && (
            <SlidesPart
              title="2. Proposal Slides"
              hint="Optional · only when you are the Presenter"
              onTitle="Use Proposal Slides"
              onAbout="Shown on the boardroom screen while you present"
              offAbout="Present the proposal without a deck"
              value={slides}
              onChange={setSlides}
            />
          )}

          <p className="note">
            <span aria-hidden="true">◉ </span>Hand tracking is omitted in the boardroom, so the room
            stays focused on the discussion. Camera framing is optional.
          </p>
        </section>

        <section className="panel stack">
          <DifficultyPart
            title="Difficulty Level"
            hint="Separate from director personality"
            help="Controls how hard the challenges are, independent of how each director behaves."
            value={difficulty}
            onChange={setDifficulty}
          />
          <TimePart title="Time Limit" limit={BOARD_TIME} value={minutes} onChange={setMinutes} />
          <CameraPart
            title="Camera"
            hint="Optional · processed locally · raw video never stored"
            onTitle="Camera On (Local Framing)"
            onAbout="Face framing only. Hand tracking is not used here."
            value={camera}
            onChange={setCamera}
          />
        </section>
      </div>

      <ActionBar
        back={BACK}
        ready={ready}
        missing="Add your meeting topic first."
        onMissing={() => setTried(true)}
        summary={summaryLine([
          "Boardroom",
          name,
          usesScenario ? BOARD_SCENARIO.summary : topic || "No topic yet",
          seats.surprised ? "Surprise directors" : `${seats.selected.length} directors`,
          difficulty,
          `${minutes} min`,
          role === "presenter" && (slides ? "Proposal slides" : "No Slides"),
          cameraSummary(camera),
        ])}
      />
    </div>
  );
}
