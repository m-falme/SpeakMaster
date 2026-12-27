import type { Metadata } from "next";
import Link from "next/link";
import { Arrow } from "@/components/arrow";
import { BeginnerBriefing } from "@/components/beginner-briefing";
import { PageHead } from "@/components/page-head";
import { BOARD_ROLE_CARDS } from "@/lib/rooms";

export const metadata: Metadata = { title: "Boardroom" };

const ICONS = {
  chair: (
    <>
      <path d="M7 11V6a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v5" />
      <path d="M5 11h14v3a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-3z" />
      <path d="M8 16v4M16 16v4M6 20h12" />
    </>
  ),
  member: (
    <>
      <circle cx="9" cy="8" r="3" />
      <circle cx="16.5" cy="9" r="2.4" />
      <path d="M3.5 19c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5" />
      <path d="M14.2 14.4c1.8.3 3.3 1.6 3.8 4.1" />
    </>
  ),
  presenter: (
    <>
      <rect x="3" y="4" width="18" height="12" rx="2" />
      <path d="M8 20h8" />
      <path d="M12 16v4" />
      <path d="M7 12V9M11 12V7M15 12v-2" />
    </>
  ),
};

export default function BoardroomPage() {
  return (
    <>
      <PageHead
        back={{ href: "/lobby", label: "Back to Lobby" }}
        title="Choose your seat at the table"
        aside={<BeginnerBriefing />}
      >
        A long boardroom table, seen from your own seat, with named directors around it. Pick the
        role you want to practise. These are seats, not outfits.
      </PageHead>

      <div className="roles">
        {BOARD_ROLE_CARDS.map(({ role, verb, title, aside, about, time, action }, index) => (
          <article key={role} className="role-card">
            <div className="role-icon">
              <svg
                width="26"
                height="26"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                aria-hidden="true"
              >
                {ICONS[role]}
              </svg>
            </div>
            <div className="role-kicker mono">
              Role 0{index + 1} · {verb}
            </div>
            <h2 className="display">
              {title} {aside && <small>{aside}</small>}
            </h2>
            <p>{about}</p>
            <p className="role-time">{time}</p>
            <Link className="btn btn-secondary btn-wide" href={`/setup/boardroom/${role}`}>
              {action} <Arrow />
            </Link>
          </article>
        ))}
      </div>

      <p className="seat-note">
        <strong>Whoever sits where:</strong> you still speak in the boardroom and answer at least a
        question or two. Nobody sits silently through the meeting.
      </p>
    </>
  );
}
