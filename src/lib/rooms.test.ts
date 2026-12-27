import { existsSync } from "node:fs";
import { describe, expect, test } from "vitest";
import {
  AUDIENCE_MIX,
  BOARD_CHAIR_ID,
  BOARD_TIME,
  DIRECTORS,
  initials,
  INTERVIEW_TIME,
  INTERVIEWERS,
  PANELS,
  portraitOf,
  PRESENTATION_TIME,
} from "./rooms";
import { resizeSeats, toggleSeat } from "./seats";
import { slidesAndCamera, summaryLine } from "./summary";

describe("room rules", () => {
  test("time limits match the signed-off rooms", () => {
    const limits = ({ min, initial, max }: { min: number; initial: number; max: number }) => [
      min,
      initial,
      max,
    ];
    expect(limits(INTERVIEW_TIME)).toEqual([5, 15, 30]);
    expect(limits(PANELS.hackathon.time)).toEqual([3, 5, 10]);
    expect(limits(PANELS.job.time)).toEqual([5, 15, 30]);
    expect(limits(PANELS.thesis.time)).toEqual([5, 15, 30]);
    expect(limits(PANELS.scholarship.time)).toEqual([5, 10, 20]);
    expect(limits(PANELS.custom.time)).toEqual([5, 10, 30]);
    expect(limits(PRESENTATION_TIME)).toEqual([1, 5, 20]);
    expect(limits(BOARD_TIME)).toEqual([5, 15, 30]);
  });

  test.each(Object.entries(PANELS))("%s has a chair and enough people", (_, panel) => {
    const ids = panel.members.map(({ id }) => id);
    expect(ids).toContain(panel.chairId);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.length).toBeGreaterThanOrEqual(panel.minMembers);
  });

  test("the boardroom chair is one of the directors", () => {
    expect(DIRECTORS.map(({ id }) => id)).toContain(BOARD_CHAIR_ID);
  });

  test("the audience mix adds up to the 12 listeners on screen", () => {
    expect(AUDIENCE_MIX.reduce((total, { count }) => total + count, 0)).toBe(12);
  });
});

describe("photographs", () => {
  const inPublic = (path: string) => existsSync(`public${path}`);
  const everyone = [
    ...INTERVIEWERS,
    ...DIRECTORS,
    ...Object.values(PANELS).flatMap(({ members }) => members),
  ];

  test.each(everyone.map((person) => [person.name, person] as const))(
    "%s has their own portrait",
    (name, person) => {
      const firstName = name.replace(/^(Prof|Dr)\. /, "").split(" ")[0].toLowerCase();
      expect(portraitOf(person)).toBe(`/people/${firstName}.jpg`);
      expect(inPublic(portraitOf(person))).toBe(true);
    },
  );

  test.each(Object.keys(PANELS))("the %s card has its room photograph", (format) => {
    expect(inPublic(`/rooms/room_${format}.jpg`)).toBe(true);
  });
});

describe("choosing seats", () => {
  const rules = { min: 2, max: 3, chairId: "chair" };

  test("adds and removes people within the limits", () => {
    expect(toggleSeat(["chair", "a"], "b", rules)).toEqual({ selected: ["chair", "a", "b"] });
    expect(toggleSeat(["chair", "a", "b"], "a", rules)).toEqual({ selected: ["chair", "b"] });
  });

  test("refuses to empty the chair, go under, or go over", () => {
    expect(toggleSeat(["chair", "a", "b"], "chair", rules).refused).toBe("chair");
    expect(toggleSeat(["chair", "a"], "a", rules).refused).toBe("min");
    const full = toggleSeat(["chair", "a", "b"], "c", rules);
    expect(full).toEqual({ selected: ["chair", "a", "b"], refused: "max" });
  });

  test("changing the number keeps the chair and earlier choices", () => {
    const everyone = ["chair", "a", "b", "c"];
    expect(resizeSeats(["chair", "b", "c"], 2, everyone, "chair")).toEqual(["chair", "b"]);
    expect(resizeSeats(["chair", "b"], 3, everyone, "chair")).toEqual(["chair", "a", "b"]);
    expect(resizeSeats(["chair", "a", "b"], 4, everyone, "chair")).toEqual(everyone);
  });
});

test("initials skip academic titles", () => {
  expect(initials("Prof. Grace Achieng")).toBe("GA");
  expect(initials("Wanjiku Mwangi")).toBe("WM");
  expect(initials("Mark")).toBe("M");
  expect(initials("  ")).toBe("");
});

test("the ready line skips empty parts", () => {
  expect(summaryLine(["Panel", false, "", "5 min"])).toBe("Panel · 5 min");
  expect(slidesAndCamera(true, true)).toBe("Slides + Camera On");
  expect(slidesAndCamera(false, false)).toBe("Audio Only");
});
