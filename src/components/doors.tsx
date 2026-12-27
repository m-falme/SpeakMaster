import Link from "next/link";
import {
  BoardroomScene,
  BoothScene,
  InterviewScene,
  PanelScene,
  PresentationScene,
} from "./door-scenes";
import { Arrow } from "./arrow";
import { Photo } from "./photo";

type Door = {
  href: string;
  title: string;
  status: string;
  /** The room behind this door belongs to a later slice. */
  later?: boolean;
  about: string;
  action: string;
  hint: string;
  guide: string;
  /** The Lobby shows a drawn window and Landing a photograph, as signed off. */
  Scene: () => React.ReactNode;
  photo: { src: string; at: string };
  /** Wording that differs on the signed-off Landing page. */
  onLanding?: { status?: string; about?: string };
};

const DOORS: readonly Door[] = [
  {
    href: "/setup/interview",
    title: "Interviews",
    status: "1-on-1",
    about: "Strictly 1-on-1 office Q&A with follow-ups. Optional CV & job description.",
    action: "Open Door",
    hint: "Click · Opens interview setup directly",
    guide: "Interviews has no format picker, so its door opens setup directly.",
    Scene: InterviewScene,
    photo: { src: "/rooms/interview.jpg", at: "50% 40%" },
  },
  {
    href: "/lobby/panels",
    title: "Panels & Defences",
    status: "2–4 Panellists",
    about: "Hackathon judging, thesis defences, job & scholarship panels.",
    action: "Choose Panel",
    hint: "Click · Opens the panel format picker",
    guide: "Panels & Defences opens a picker where you choose the panel situation.",
    Scene: PanelScene,
    photo: { src: "/rooms/room_hackathon.jpg", at: "50% 45%" },
  },
  {
    href: "/lobby/presentations",
    title: "Presentations",
    status: "Slides / Stage",
    about: "Online video call, in-person room, or formal public speaking hall.",
    action: "Choose Mode",
    hint: "Click · Opens the presentation mode picker",
    guide: "Presentations opens a picker where you choose the presentation situation.",
    Scene: PresentationScene,
    photo: { src: "/rooms/presentations_public.jpg", at: "50% 60%" },
  },
  {
    href: "/lobby/boardroom",
    title: "Boardroom",
    status: "3 Roles",
    about: "Long-table executive discussion: Chair, Board Member, or Presenter.",
    action: "Pick Role",
    hint: "Click · Opens the boardroom role picker",
    guide: "Boardroom opens a role picker where you choose your seat at the table.",
    Scene: BoardroomScene,
    photo: { src: "/rooms/boardroom.jpg", at: "50% 55%" },
    onLanding: { about: "Long rectangular table: Chair, Board Member, or Presenter." },
  },
  {
    href: "/drills",
    title: "Daily Drills",
    status: "Not built yet",
    later: true,
    about: "5 daily vocabulary words + 1–2 min targeted micro-drills.",
    action: "Enter Booth",
    hint: "Click · The warm-up booth is not built yet",
    guide: "Daily Drills will open the warm-up booth. That room is not built yet.",
    Scene: BoothScene,
    photo: { src: "/rooms/booth.jpg", at: "50% 50%" },
    onLanding: { status: "Today’s Drill Ready" },
  },
];

/** The five architectural doors, full size in the Lobby and small on Landing. */
export function Doors({
  small = false,
  onPreview,
}: {
  small?: boolean;
  /** Called with a door's guide on hover or focus, and null when it ends. */
  onPreview?: (guide: string | null) => void;
}) {
  const Title = small ? "h3" : "h2";

  return (
    <div className={small ? "hallway hallway-small" : "hallway"}>
      {DOORS.map(({ Scene, photo, onLanding, later, ...door }, index) => {
        const status = (small && onLanding?.status) || door.status;
        return (
          <Link
            key={door.href}
            className="door"
            href={door.href}
            onMouseEnter={onPreview && (() => onPreview(door.guide))}
            onMouseLeave={onPreview && (() => onPreview(null))}
            onFocus={onPreview && (() => onPreview(door.guide))}
            onBlur={onPreview && (() => onPreview(null))}
          >
            <div className="door-leaf">
              <span className="door-top">
                <span className="door-number mono">ROOM 0{index + 1}</span>
                <span className={later && !small ? "door-status door-status-later" : "door-status"}>
                  {status}
                </span>
              </span>
              <span className="door-window">
                {small ? <Photo {...photo} width={215} /> : <Scene />}
              </span>
              <span className="door-handle" aria-hidden="true" />
              <Title className="door-title display">{door.title}</Title>
              <span className="door-about">{(small && onLanding?.about) || door.about}</span>
              <span className="door-action">
                <span>{door.action}</span>
                <span>
                  <Arrow />
                </span>
              </span>
            </div>
            {!small && (
              <span className="door-hint" aria-hidden="true">
                {door.hint}
              </span>
            )}
          </Link>
        );
      })}
    </div>
  );
}
