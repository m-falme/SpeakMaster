"use client";

import { useState } from "react";
import { PageHead } from "@/components/page-head";
import { choiceFromProfile, fieldSummary } from "@/lib/fields";
import { INTERVIEW_TIME, INTERVIEWERS, type Difficulty } from "@/lib/rooms";
import { cameraSummary, summaryLine } from "@/lib/summary";
import { ActionBar, CameraPart, DifficultyPart, Part, TimePart } from "./controls";
import { FieldPicker } from "./field-picker";
import { LocalText, LocalTextNote } from "./local-text";
import { People } from "./people";

const BACK = { href: "/lobby", label: "Back to Lobby" };

export function InterviewSetup({
  scope,
  profileField,
}: {
  scope: string;
  profileField: string | null;
}) {
  const [interviewerId, setInterviewerId] = useState(INTERVIEWERS[0].id);
  const [surprised, setSurprised] = useState(false);
  const [field, setField] = useState(() =>
    choiceFromProfile(profileField, {
      area: "Software Engineering",
      branch: "Backend Engineering",
      specialism: "",
    }),
  );
  const [difficulty, setDifficulty] = useState<Difficulty>("Medium");
  const [minutes, setMinutes] = useState(INTERVIEW_TIME.initial);
  const [camera, setCamera] = useState(true);
  const [tried, setTried] = useState(false);

  const topic = fieldSummary(field);
  const interviewer = INTERVIEWERS.find(({ id }) => id === interviewerId);

  return (
    <div className="setup">
      <PageHead
        back={BACK}
        title="Set Up Your One-on-One Interview"
        aside={<span className="step-pill mono">Room 01 · Interview setup</span>}
      >
        Choose your field, add your CV or job description if you like, and pick the interviewer who
        will sit across from you.
      </PageHead>

      <section className="panel">
        <Part
          large
          title="1. Choose Your Interviewer"
          hint="One interviewer only · Personality is separate from difficulty · Preview a voice before you choose"
        >
          <People
            choose="one"
            layout="interview"
            people={INTERVIEWERS}
            selected={[interviewerId]}
            surprise={{
              tag: "Unknown",
              about: "One of the four interviewers is chosen at random, like a real invite.",
            }}
            surprised={surprised}
            onSurprise={setSurprised}
            onPick={(id) => {
              setSurprised(false);
              setInterviewerId(id);
            }}
          />
        </Part>
      </section>

      <div className="setup-grid setup-grid-interview">
        <section className="panel stack">
          <Part title="2. Field / Topic" required hint="Required · shapes the questions">
            <FieldPicker
              showPath
              choice={field}
              onChange={setField}
              label="Field or topic"
              placeholder="Type the field or role you are interviewing for"
              invalid={tried && !topic}
            />
          </Part>
          <Part
            title="3. CV & Job Description"
            hint="Optional · grounds questions in your background"
          >
            <CvAndJobDescription scope={scope} />
          </Part>
        </section>

        <section className="panel stack">
          <div className="two-up">
            <DifficultyPart
              title="4. Difficulty Level"
              help="Controls question depth and pressure, independent of the interviewer’s personality."
              value={difficulty}
              onChange={setDifficulty}
            />
            <TimePart
              title="5. Time Limit"
              limit={INTERVIEW_TIME}
              value={minutes}
              onChange={setMinutes}
            />
          </div>
          <CameraPart
            title="6. Camera / Visual Notes (MediaPipe)"
            onAbout="Eye line, posture and hand movement only — never emotion"
            offAbout="Speech measurements & AI coaching without webcam"
            value={camera}
            onChange={setCamera}
          />
        </section>
      </div>

      <ActionBar
        back={BACK}
        feature="interviewRoom"
        ready={Boolean(topic)}
        missing="Add your field or topic first."
        onMissing={() => setTried(true)}
        summary={summaryLine([
          "One-on-One Interview",
          topic || "No topic yet",
          surprised ? "Surprise interviewer" : `${interviewer?.name} (${interviewer?.tag})`,
          difficulty,
          `${minutes} min`,
          cameraSummary(camera),
        ])}
      />
    </div>
  );
}

/** Shared by the one-on-one interview and the job interview panel. */
export function CvAndJobDescription({ scope }: { scope: string }) {
  return (
    <>
      <div className="materials">
        <LocalText
          scope={scope}
          kind="cv"
          title="Your CV"
          placeholder="Paste the text of your CV here"
        />
        <LocalText
          scope={scope}
          kind="job-description"
          title="Job Description"
          placeholder="Paste the job description here"
        />
      </div>
      <LocalTextNote />
    </>
  );
}
