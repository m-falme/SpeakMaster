import type { Metadata } from "next";
import Link from "next/link";
import { Arrow } from "@/components/arrow";
import { PageHead } from "@/components/page-head";
import { Photo } from "@/components/photo";

export const metadata: Metadata = { title: "Presentations" };

const LISTENERS = [
  { photo: "amina", reaction: "Nodding" },
  { photo: "brian" },
  { photo: "wanjiku", reaction: "Attentive" },
  { photo: "david" },
];

export default function PresentationsPage() {
  return (
    <>
      <PageHead
        back={{ href: "/lobby", label: "Back to Lobby" }}
        title="Presentations"
        aside={<span className="step-pill mono">Step 2 of 3 · Choose mode</span>}
      >
        Both rooms here put you in front of an audience that reacts to how you deliver. The audience
        listens; nobody is named. These rooms are coming soon; for now, choose a situation to
        explore its setup.
      </PageHead>

      <div className="picker picker-two">
        <Link className="pick-card" href="/setup/presentations/online">
          <div className="pick-scene">
            <div className="split-scene">
              <div>
                <OnlineCall />
                <span className="scene-band">Online · video call + shared slides</span>
              </div>
              <div>
                <div className="scene-photo">
                  <Photo src="/rooms/room_inperson.jpg" at="50% 45%" width={460} />
                </div>
                <span className="scene-band">In-Person / Normal · seminar room</span>
              </div>
            </div>
          </div>
          <div className="pick-body">
            <Chips />
            <h2 className="display">Presentation Room</h2>
            <p>
              One room with two modes. You choose Online or In-Person in setup, and each mode explains
              what it looks like.
            </p>
            <div className="mode-notes">
              <div>
                <h3>
                  <span>
                    <svg
                      width="15"
                      height="15"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      aria-hidden="true"
                    >
                      <rect x="2" y="4" width="20" height="13" rx="2" />
                      <path d="M8 21h8M12 17v4" />
                    </svg>
                  </span>
                  Online
                </h3>
                <p>
                  A video-call grid of listeners with your shared slides, like Zoom or Meet. Looking
                  into the camera reads as looking at your listeners.
                </p>
              </div>
              <div>
                <h3>
                  <span>
                    <svg
                      width="15"
                      height="15"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      aria-hidden="true"
                    >
                      <path d="M4 20V9l8-5 8 5v11" />
                      <path d="M9 20v-6h6v6" />
                    </svg>
                  </span>
                  In-Person / Normal
                </h3>
                <p>
                  You stand at a lectern in a classroom or seminar room, looking out at seated
                  attendees. An optional projection screen shows your slides.
                </p>
              </div>
            </div>
            <div className="note">
              <span aria-hidden="true">◉ </span>If Q&amp;A is enabled, listeners may raise hands and
              ask questions only after you finish, never mid-talk.
            </div>
          </div>
          <div className="pick-foot">
            <span>Configure Presentation Room</span>
            <span>
              <Arrow />
            </span>
          </div>
        </Link>

        <Link className="pick-card" href="/setup/presentations/public-speaking">
          <div className="pick-scene">
            <Photo src="/rooms/room_public2.jpg" at="50% 40%" width={630} />
            <span className="pick-count">Formal hall · audience reactions</span>
          </div>
          <div className="pick-body">
            <Chips />
            <h2 className="display">Public Speaking</h2>
            <p>
              A formal speech from a stage lectern, looking out across an auditorium audience.
            </p>
            <ul className="rules">
              <Rule>
                <b>Audience reactions.</b> Strong delivery holds the room: people lean in and nod. If
                you lose energy, ramble or pile up fillers, listeners drift off, glance at phones or
                walk out.
              </Rule>
              <Rule no>
                <b>Nobody raises a hand</b> or interrupts during the speech.
              </Rule>
              <Rule no>
                <b>No Q&amp;A after a normal speech.</b> Questions only follow a pitch-style talk where
                they are natural.
              </Rule>
              <Rule>
                <b>Replay with reactions</b> afterwards: a timeline of when listeners nodded, lost
                interest or checked phones.
              </Rule>
            </ul>
          </div>
          <div className="pick-foot">
            <span>Configure Public Speaking</span>
            <span>
              <Arrow />
            </span>
          </div>
        </Link>
      </div>
    </>
  );
}

/** A small picture of the online room: shared slides beside the listeners. */
function OnlineCall() {
  return (
    <div className="call" aria-hidden="true">
      <div className="call-slide">
        <b className="display">Mobile Money on Campus</b>
        <div className="call-bars">
          {[40, 58, 74, 92].map((height) => (
            <i key={height} style={{ height: `${height}%` }} />
          ))}
        </div>
      </div>
      <div className="call-tiles">
        {LISTENERS.map(({ photo, reaction }) => (
          <div key={photo}>
            <Photo src={`/people/${photo}.jpg`} at="50% 20%" width={110} />
            {reaction && <span>{reaction}</span>}
          </div>
        ))}
      </div>
    </div>
  );
}

function Chips() {
  return (
    <div className="chips">
      <span className="chip mono">5 min default · 20 min max</span>
      <span className="chip chip-strong">Optional Slides</span>
      <span className="chip">Unnamed Audience</span>
    </div>
  );
}

function Rule({ no = false, children }: { no?: boolean; children: React.ReactNode }) {
  return (
    <li>
      <span className={no ? "rule-mark rule-mark-no" : "rule-mark"} aria-hidden="true">
        {no ? "✕" : "✓"}
      </span>
      <span>{children}</span>
    </li>
  );
}
