import "fake-indexeddb/auto";
import { beforeAll, expect, test, vi } from "vitest";
import {
  CONNECTION_PROBLEM,
  holdSession,
  onSessionSaved,
  saveOrHold,
  sendHeld,
  type SaveAnswer,
} from "./held-sessions";
import type { PracticeSession } from "./sessions";

beforeAll(() => vi.stubGlobal("window", new EventTarget()));

const make = (id: string, startedAt: string, retryOf: string | null = null) =>
  ({ id, startedAt, retryOf }) as PracticeSession;

const online = () => vi.fn(async (): Promise<SaveAnswer> => ({ saved: true }));
const offline = () =>
  vi.fn(async (): Promise<SaveAnswer> => {
    throw new TypeError("Failed to fetch");
  });
const idsSent = (save: ReturnType<typeof vi.fn>) => save.mock.calls.map(([session]) => session.id);

test("a saved session is not kept in the browser", async () => {
  expect(await saveOrHold("user:a", make("1", "2026-01-01"), online())).toEqual({
    saved: true,
    held: false,
  });
  const later = online();
  expect(await sendHeld("user:a", later)).toBe(0);
  expect(later).not.toHaveBeenCalled();
});

test("offline sessions are held, then sent once, oldest first", async () => {
  const newer = make("newer", "2026-01-03", "older");
  const older = make("older", "2026-01-02");
  await holdSession("user:b", older);
  expect(await saveOrHold("user:b", newer, offline())).toEqual({
    saved: false,
    held: true,
    message: CONNECTION_PROBLEM,
  });

  const saved = vi.fn();
  const stop = onSessionSaved("newer", saved);
  const save = online();
  // The page loading and the internet returning can both ask at once.
  expect(await Promise.all([sendHeld("user:b", save), sendHeld("user:b", save)])).toEqual([2, 2]);
  expect(idsSent(save)).toEqual(["older", "newer"]);
  expect(saved).toHaveBeenCalledOnce();
  stop();
  expect(await sendHeld("user:b", save)).toBe(0);
});

test("a retry waits for the attempt it repeats", async () => {
  await holdSession("user:c", make("first", "2026-01-01"));
  const save = online();
  await saveOrHold("user:c", make("again", "2026-01-02", "first"), save);
  expect(idsSent(save)[0]).toBe("first");
});

test("another account's sessions are never sent", async () => {
  await holdSession("user:d", make("private", "2026-01-01"));
  const save = online();
  expect(await sendHeld("user:e", save)).toBe(0);
  expect(save).not.toHaveBeenCalled();
});

test("a refused session stays held", async () => {
  await holdSession("user:f", make("refused", "2026-01-01"));
  expect(await sendHeld("user:f", async () => ({ saved: false, message: "Log in" }))).toBe(0);
  expect(await sendHeld("user:f", online())).toBe(1);
});

test("without browser storage it still tries to save, and says nothing was held", async () => {
  const open = vi.spyOn(indexedDB, "open").mockImplementation(() => {
    throw new Error("Storage is blocked");
  });
  const session = make("x", "2026-01-01");
  expect(await saveOrHold("user:g", session, online())).toEqual({ saved: true, held: false });
  expect(await saveOrHold("user:g", session, offline())).toMatchObject({ saved: false, held: false });
  open.mockRestore();
});
