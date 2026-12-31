import type { Metadata } from "next";
import Link from "next/link";
import { Arrow } from "@/components/arrow";
import { PageHead } from "@/components/page-head";
import { Photo } from "@/components/photo";
import { PANELS, type PanelFormat } from "@/lib/rooms";

export const metadata: Metadata = { title: "Panels & Defences" };

type Card = {
  format: PanelFormat;
  shown: string;
  limits: string;
  feature: string;
  highlight?: boolean;
  about: string;
  action: string;
};

const CARDS: readonly Card[] = [
  {
    format: "hackathon",
    shown: "3 judges shown · up to 4",
    limits: "3–4 Judges · 5 min default · 10 max",
    feature: "Saved Project + Gap Analysis",
    highlight: true,
    about:
      "Pitch your project in a few minutes, with optional slides, then defend it in judge Q&A. During the live pitch the judges act as if they know nothing about your project beforehand.",
    action: "Configure Hackathon Room",
  },
  {
    format: "job",
    shown: "3 interviewers shown",
    limits: "2–3 Interviewers · 15 min · 30 max",
    feature: "CV & JD Optional",
    about:
      "Face a multi-person hiring panel, such as HR, a technical lead and the hiring manager, taking turns with behavioural and role-specific questions. Unlike the one-on-one interview.",
    action: "Configure Job Panel",
  },
  {
    format: "thesis",
    shown: "3 academic panellists",
    limits: "3 Panellists · 15 min · 30 max",
    feature: "Slides Supported",
    highlight: true,
    about:
      "Defend your final-year project or research in front of academic lecturers who question the problem statement, methodology, implementation and limitations.",
    action: "Configure Defence Room",
  },
  {
    format: "scholarship",
    shown: "3 committee members",
    limits: "2–3 Panellists · 10 min · 20 max",
    feature: "Merit · Goals · Leadership · Impact",
    about:
      "Practise explaining your academic merit, future goals, leadership and community impact to a formal scholarship or fellowship selection committee.",
    action: "Configure Scholarship Panel",
  },
  {
    format: "custom",
    shown: "You choose 2–4 panellists",
    limits: "2–4 Panellists · You set the time",
    feature: "You Describe the Panel",
    about:
      "Describe any other real panel, such as a grant committee, tender defence, review panel or startup pitch, and choose how many panellists sit across from you.",
    action: "Configure Custom Panel",
  },
];

export default function PanelsPage() {
  return (
    <>
      <PageHead
        back={{ href: "/lobby", label: "Back to Lobby" }}
        title="Panels and Defences"
        aside={<span className="step-pill mono">Step 2 of 3 · Choose format</span>}
      >
        Every room here seats you across from 2–4 named panellists. One of them is the panel chair,
        who opens the session and explains the format. These rooms are coming soon; for now, choose
        a situation to explore its setup.
      </PageHead>
      <div className="picker">
        {CARDS.map(({ format, shown, limits, feature, highlight, about, action }) => (
          <Link key={format} className="pick-card" href={`/setup/panels/${format}`}>
            <div className="pick-scene">
              <Photo src={`/rooms/room_${format}.jpg`} at="50% 38%" width={420} />
              <span className="pick-count">{shown}</span>
            </div>
            <div className="pick-body">
              <div className="chips">
                <span className="chip mono">{limits}</span>
                <span className={highlight ? "chip chip-strong" : "chip"}>{feature}</span>
              </div>
              <h2 className="display">{PANELS[format].name}</h2>
              <p>{about}</p>
            </div>
            <div className="pick-foot">
              <span>{action}</span>
              <span>
                <Arrow />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </>
  );
}
