import { describe, expect, test } from "vitest";
import { LATER, notBuiltYet } from "./later";
import { activeDestination, crumbsFor, DESTINATIONS } from "./navigation";

const labels = (path: string) => crumbsFor(path).map(({ label }) => label);

test("the top bar has the five signed-off destinations", () => {
  expect(DESTINATIONS.map(({ label }) => label)).toEqual([
    "Lobby",
    "Daily Drills",
    "Learning Path",
    "Progress",
    "Profile",
  ]);
});

test("pickers and setups keep the Lobby highlighted", () => {
  for (const path of ["/lobby", "/lobby/panels", "/setup/interview", "/setup/boardroom/chair"]) {
    expect(activeDestination(path)).toBe("/lobby");
  }
  expect(activeDestination("/learning-path/baseline")).toBe("/learning-path");
  expect(activeDestination("/sessions/some-id")).toBe("/progress");
  expect(activeDestination("/lobbyist")).toBeNull();
});

describe("breadcrumbs", () => {
  test("follow the signed-off wording", () => {
    expect(labels("/lobby")).toEqual([]);
    expect(labels("/lobby/panels")).toEqual(["Lobby", "Panels & Defences"]);
    expect(labels("/setup/interview")).toEqual(["Lobby", "Interviews", "Setup"]);
    expect(labels("/sessions/some-id")).toEqual([
      "Lobby",
      "One-on-One Interview",
      "Session Report",
    ]);
    expect(labels("/setup/panels/thesis")).toEqual([
      "Lobby",
      "Panels & Defences",
      "Project / Thesis Defence",
    ]);
    expect(labels("/setup/presentations/in-person")).toEqual([
      "Lobby",
      "Presentations",
      "Presentation Room · In-Person",
    ]);
  });

  test("are empty for setups that do not exist", () => {
    expect(crumbsFor("/setup/panels/unknown")).toEqual([]);
    expect(crumbsFor("/setup/panels/toString")).toEqual([]);
  });
});

test("later parts name the slice agreed in the plan", () => {
  const slices = Object.fromEntries(
    Object.entries(LATER).map(([feature, { slice }]) => [feature, slice]),
  );
  expect(slices).toEqual({
    otherRooms: 6,
    voicePreview: 5,
    projects: 6,
    slides: 7,
    pdfText: 7,
    drills: 8,
    learningPath: 8,
    baseline: 8,
    progress: 8,
    profile: 8,
  });
  expect(notBuiltYet("voicePreview")).toBe("Voice previews are not built yet (slice 5).");
});
