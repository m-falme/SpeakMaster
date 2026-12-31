"use client";

import { useState } from "react";
import { useNotice } from "@/components/notice";
import { PageHead } from "@/components/page-head";
import { AfterInterview } from "@/components/session/after-interview";
import {
  InterviewSession,
  type FinishedInterview,
  type InterviewPlan,
} from "@/components/session/interview-session";
import { choiceFromProfile, fieldPath, fieldSummary } from "@/lib/fields";
import { greetingFor } from "@/lib/greeting";
import { liveInterviewer } from "@/lib/interview/live";
import { prepareQuestions } from "@/lib/interview/questions";
import { loadItem, scopeFor, type LocalItemKind } from "@/lib/local-items";
import { MAX_FIELD_LENGTH } from "@/lib/profile";
import { INTERVIEW_TIME, INTERVIEWERS, type Difficulty } from "@/lib/rooms";
import type { SessionSettings } from "@/lib/sessions";
import { cameraSummary, summaryLine } from "@/lib/summary";
import { ActionBar, CameraPart, DifficultyPart, Part, TimePart } from "./controls";
import { FieldPicker } from "./field-picker";
import { LocalText, LocalTextNote } from "./local-text";
import { People } from "./people";

const BACK = { href: "/lobby", label: "Back to Lobby" };

const anyInterviewer = () => INTERVIEWERS[Math.floor(Math.random() * INTERVIEWERS.length)];

/** Unreadable browser storage means no CV questions, not a blocked interview. */
const savedText = (scope: string, kind: LocalItemKind) =>
  loadItem(scope, kind).then(
    (item) => item?.text,
    () => null,
  );

export function InterviewSetup({
  scope,
  profileField,
  hasLiveAi,
  retry = null,
}: {
  scope: string;
  profileField: string | null;
  hasLiveAi: boolean;
  /** The settings of an earlier session, when the user is trying it again. */
  retry?: SessionSettings | null;
}) {
  const notify = useNotice();
  const [retryOf, setRetryOf] = useState(retry?.retryOf ?? null);
  const [plan, setPlan] = useState<InterviewPlan | null>(null);
  const [finished, setFinished] = useState<FinishedInterview | null>(null);
  const [interviewerId, setInterviewerId] = useState(retry?.interviewerId ?? INTERVIEWERS[0].id);
  const [surprised, setSurprised] = useState(false);
  const [field, setField] = useState(() =>
    choiceFromProfile(retry?.field ?? profileField, {
      area: "Software Engineering",
      branch: "Backend Engineering",
      specialism: "",
    }),
  );
  const [difficulty, setDifficulty] = useState<Difficulty>(retry?.difficulty ?? "Medium");
  const [minutes, setMinutes] = useState(retry?.limitMinutes ?? INTERVIEW_TIME.initial);
  const [camera, setCamera] = useState(true);
  const [tried, setTried] = useState(false);

  const topic = fieldSummary(field);
  const interviewer = INTERVIEWERS.find(({ id }) => id === interviewerId);

  async function enter() {
    if (scope === scopeFor(null)) {
      notify("Log in or create an account first, so your interview can be saved to it.");
      return;
    }
    const [cv, jobDescription] = await Promise.all([
      savedText(scope, "cv"),
      savedText(scope, "job-description"),
    ]);
    const chosen = surprised
      ? anyInterviewer()
      : (interviewer ?? INTERVIEWERS[0]);
    const path = fieldPath(field).slice(0, MAX_FIELD_LENGTH);

    setPlan({
      topic,
      interviewer: chosen,
      camera,
      questions: prepareQuestions({
        field: topic,
        fieldPath: path,
        difficulty,
        greeting: greetingFor(new Date().getHours()),
        cv,
        jobDescription,
      }),
      live: hasLiveAi
        ? liveInterviewer({
            interviewerId: chosen.id,
            field: path,
            difficulty,
            cv: cv ?? null,
            jobDescription: jobDescription ?? null,
          })
        : null,
      settings: {
        retryOf,
        field: path,
        interviewerId: chosen.id,
        difficulty,
        limitMinutes: minutes,
      },
    });
  }

  /** Repeats an interview that has not reached the account yet. */
  function repeat(sessionId: string) {
    setRetryOf(sessionId);
    setPlan(null);
    setFinished(null);
  }

  if (finished) return <AfterInterview scope={scope} finished={finished} onRetry={repeat} />;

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
          hint="One interviewer only · Personality is separate from difficulty · Voice previews are coming soon"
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
            title="6. Camera"
            onTitle="Camera On (Self-View)"
            onAbout="You see yourself in the room. Your camera is not analysed."
            offAbout="Speech measurements & AI coaching without webcam"
            value={camera}
            onChange={setCamera}
          />
        </section>
      </div>

      <ActionBar
        back={BACK}
        onEnter={enter}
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

      {plan && (
        <InterviewSession plan={plan} onCancel={() => setPlan(null)} onFinish={setFinished} />
      )}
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
