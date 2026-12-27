import "fake-indexeddb/auto";
import { describe, expect, test } from "vitest";
import {
  checkTextFile,
  itemKey,
  loadItem,
  MAX_TEXT_LENGTH,
  removeItem,
  saveItem,
  scopeFor,
} from "./local-items";

const mark = scopeFor("user-1");
const other = scopeFor("user-2");
const guest = scopeFor(null);

describe("scopes", () => {
  test("each account and the guest have their own keys", () => {
    const keys = [mark, other, guest].map((scope) => itemKey(scope, "cv"));
    expect(keys).toEqual(["user:user-1/cv", "user:user-2/cv", "guest/cv"]);
  });

  test("an account whose id is 'guest' is not the guest", () => {
    expect(scopeFor("guest")).not.toBe(guest);
  });
});

describe("saving", () => {
  test("text comes back only for the account and kind that saved it", async () => {
    await saveItem(mark, "cv", { text: "  My CV  ", fileName: "cv.txt" });

    expect(await loadItem(mark, "cv")).toMatchObject({ text: "My CV", fileName: "cv.txt" });
    expect(await loadItem(other, "cv")).toBeNull();
    expect(await loadItem(guest, "cv")).toBeNull();
    expect(await loadItem(mark, "job-description")).toBeNull();
  });

  test("saving again replaces the earlier text", async () => {
    await saveItem(guest, "job-description", { text: "First", fileName: null });
    await saveItem(guest, "job-description", { text: "Second", fileName: null });
    expect((await loadItem(guest, "job-description"))?.text).toBe("Second");
  });

  test("Remove deletes one item and leaves the rest", async () => {
    await saveItem(mark, "cv", { text: "Mine", fileName: null });
    await saveItem(other, "cv", { text: "Theirs", fileName: null });
    await removeItem(mark, "cv");

    expect(await loadItem(mark, "cv")).toBeNull();
    expect((await loadItem(other, "cv"))?.text).toBe("Theirs");
  });

  test("empty and oversized text is refused", async () => {
    await expect(saveItem(guest, "cv", { text: "  ", fileName: null })).rejects.toThrow();
    await expect(
      saveItem(guest, "cv", { text: "a".repeat(MAX_TEXT_LENGTH + 1), fileName: null }),
    ).rejects.toThrow();
  });
});

test("only a reasonable .txt file is accepted for now", () => {
  const file = { name: "cv.txt", type: "text/plain", size: 2000 };
  expect(checkTextFile(file)).toBe("ok");
  expect(checkTextFile({ ...file, name: "CV.PDF", type: "" })).toBe("pdf");
  expect(checkTextFile({ ...file, name: "cv.docx" })).toBe("unsupported");
  expect(checkTextFile({ ...file, size: MAX_TEXT_LENGTH * 4 + 1 })).toBe("too-large");
});
