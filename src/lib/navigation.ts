import { BOARD_ROLES, PANELS, PRESENTATIONS } from "./rooms";

export const DESTINATIONS = [
  { label: "Lobby", href: "/lobby" },
  { label: "Daily Drills", href: "/drills" },
  { label: "Learning Path", href: "/learning-path" },
  { label: "Progress", href: "/progress" },
  { label: "Profile", href: "/profile" },
] as const;

export type Crumb = { label: string; href?: string; strong?: boolean };

const LOBBY: Crumb = { label: "Lobby", href: "/lobby" };

/** Pickers and room setups sit behind the Lobby, and reports behind Progress. */
export function activeDestination(pathname: string): string | null {
  if (isUnder(pathname, "/setup")) return "/lobby";
  if (isUnder(pathname, "/sessions")) return "/progress";
  return DESTINATIONS.find(({ href }) => isUnder(pathname, href))?.href ?? null;
}

export function crumbsFor(pathname: string): Crumb[] {
  const [area, group, item] = pathname.split("/").filter(Boolean);

  if (area === "lobby") {
    if (group === "panels") return [LOBBY, { label: "Panels & Defences", strong: true }];
    if (group === "presentations") return [LOBBY, { label: "Presentations", strong: true }];
    if (group === "boardroom") return [LOBBY, { label: "Boardroom", strong: true }];
  }

  if (area === "sessions" && group) {
    return [
      LOBBY,
      { label: "One-on-One Interview", href: "/setup/interview" },
      { label: "Session Report", strong: true },
    ];
  }

  if (area === "setup") {
    if (group === "interview") {
      return [LOBBY, { label: "Interviews", strong: true }, { label: "Setup" }];
    }
    if (group === "panels" && item && Object.hasOwn(PANELS, item)) {
      return [
        LOBBY,
        { label: "Panels & Defences", href: "/lobby/panels" },
        { label: PANELS[item as keyof typeof PANELS].name, strong: true },
      ];
    }
    if (group === "presentations" && item && Object.hasOwn(PRESENTATIONS, item)) {
      return [
        LOBBY,
        { label: "Presentations", href: "/lobby/presentations" },
        { label: PRESENTATIONS[item as keyof typeof PRESENTATIONS].crumb, strong: true },
      ];
    }
    if (group === "boardroom" && item && Object.hasOwn(BOARD_ROLES, item)) {
      return [
        LOBBY,
        { label: "Boardroom", href: "/lobby/boardroom" },
        { label: BOARD_ROLES[item as keyof typeof BOARD_ROLES].name, strong: true },
      ];
    }
  }

  return [];
}

function isUnder(pathname: string, base: string): boolean {
  return pathname === base || pathname.startsWith(`${base}/`);
}
