import Link from "next/link";
import { Arrow } from "./arrow";
import { Photo } from "./photo";

type Picture = { src: string; at: string };

type Door = {
  href: string;
  title: string;
  status: string;
  /** The room behind this door is not built yet. */
  later?: boolean;
  about: string;
  action: string;
  /** Written on the hallway floor below the door, in the Lobby. */
  hint: string;
  guide: string;
  photo: Picture;
  /** The approved landing page shows another panel behind this door. */
  landingPhoto?: Picture;
};

const DOORS: readonly Door[] = [
  {
    href: "/setup/interview",
    title: "Interviews",
    status: "1-on-1",
    about: "Strictly 1-on-1 office Q&A with follow-ups. Optional CV and job description.",
    action: "Open Door",
    hint: "Opens interview setup directly",
    guide: "Interviews has no format picker, so its door opens setup directly.",
    photo: { src: "/rooms/interview.jpg", at: "50% 40%" },
  },
  {
    href: "/lobby/panels",
    title: "Panels & Defences",
    status: "2–4 panellists",
    about: "Hackathon judging, thesis defences, job and scholarship panels.",
    action: "Choose Panel",
    hint: "Opens the panel format picker",
    guide: "Panels & Defences is coming soon. You can choose a panel and explore its setup.",
    photo: { src: "/rooms/room_job.jpg", at: "50% 45%" },
    landingPhoto: { src: "/rooms/room_hackathon.jpg", at: "50% 45%" },
  },
  {
    href: "/lobby/presentations",
    title: "Presentations",
    status: "Slides / stage",
    about: "Online video call, in-person room, or formal public speaking hall.",
    action: "Choose Mode",
    hint: "Opens the presentation mode picker",
    guide: "Presentations is coming soon. You can choose a mode and explore its setup.",
    photo: { src: "/rooms/presentations_public.jpg", at: "50% 60%" },
  },
  {
    href: "/lobby/boardroom",
    title: "Boardroom",
    status: "3 roles",
    about: "Long rectangular table: Chair, Board Member, or Presenter.",
    action: "Pick Role",
    hint: "Opens the boardroom role picker",
    guide: "Boardroom is coming soon. You can choose your seat and explore its setup.",
    photo: { src: "/rooms/boardroom.jpg", at: "50% 55%" },
  },
  {
    href: "/drills",
    title: "Daily Drills",
    status: "Coming soon",
    later: true,
    about: "5 daily vocabulary words and 1–2 minute targeted micro-drills.",
    action: "Coming soon",
    hint: "The warm-up booth is coming soon",
    guide: "Daily Drills will open the warm-up booth. That room is coming soon.",
    photo: { src: "/rooms/booth.jpg", at: "50% 50%" },
  },
];

/** The five doors along the hallway, on the landing page and in the Lobby. */
export function Doors({
  landing = false,
  onPreview,
}: {
  landing?: boolean;
  /** Called with a door's guide on hover or focus, and null when it ends. */
  onPreview?: (guide: string | null) => void;
}) {
  const Title = landing ? "h3" : "h2";

  return (
    <div className={landing ? "hall hall-landing" : "hall"}>
      <div className="doors">
        {DOORS.map((door, index) => (
          <Link
            key={door.href}
            className="door"
            href={door.href}
            onMouseEnter={onPreview && (() => onPreview(door.guide))}
            onMouseLeave={onPreview && (() => onPreview(null))}
            onFocus={onPreview && (() => onPreview(door.guide))}
            onBlur={onPreview && (() => onPreview(null))}
          >
            <span className="door-frame">
              <span className="door-slab">
                <span className="door-window">
                  <Photo {...((landing && door.landingPhoto) || door.photo)} width={570} />
                  <span className="door-top">
                    <span className="door-number mono">ROOM 0{index + 1}</span>
                    <span className="door-status">{door.status}</span>
                  </span>
                </span>
                <span className="door-panel">
                  <span className="door-handle" aria-hidden="true" />
                  <Title className="door-title display">{door.title}</Title>
                  <span className="door-about">{door.about}</span>
                  <span className="door-action">
                    {door.action}
                    {!door.later && <Arrow />}
                  </span>
                </span>
              </span>
            </span>
            {!landing && <span className="door-hint">{door.hint}</span>}
          </Link>
        ))}
      </div>
      <div className="hall-floor" />
    </div>
  );
}
