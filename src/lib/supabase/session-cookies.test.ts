import { expect, test } from "vitest";
import { sessionCookieOptions } from "./session-cookies";

const options = { path: "/", maxAge: 1000, expires: new Date(0) };

test("keeps the lifetime when the user asked to stay logged in", () => {
  expect(sessionCookieOptions("sb-auth-token", options, true)).toBe(options);
});

test("otherwise the login ends with the browser session", () => {
  expect(sessionCookieOptions("sb-auth-token", options, false)).toEqual({ path: "/" });
});

test("never turns a deletion into a cookie that stays", () => {
  const deletion = { path: "/", maxAge: 0 };
  expect(sessionCookieOptions("sb-auth-token", deletion, false)).toBe(deletion);
});

test("keeps the code that an emailed link needs", () => {
  expect(sessionCookieOptions("sb-auth-token-code-verifier", options, false)).toBe(options);
});
