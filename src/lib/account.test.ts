import { describe, expect, test } from "vitest";
import { authErrorMessage, checkSignUp, emailLinkTarget, firstName } from "./auth-rules";
import { greetingFor } from "./greeting";
import { cleanOnboarding, MAX_FIELD_LENGTH } from "./profile";

describe("sign up", () => {
  const valid = { name: "Test Person", email: "a@example.com", password: "12345678", consent: true };

  test("accepts complete details", () => {
    expect(checkSignUp(valid)).toEqual({});
  });

  test("explains each problem beside its own field", () => {
    const errors = checkSignUp({ name: "", email: "a@b", password: "short", consent: false });
    expect(Object.keys(errors).sort()).toEqual(["consent", "email", "name", "password"]);
  });

  test("cannot go ahead without consent", () => {
    expect(checkSignUp({ ...valid, consent: false })).toHaveProperty("consent");
  });
});

test("emailed links cannot lead to another site", () => {
  expect(emailLinkTarget("/update-password")).toBe("/update-password");
  for (const next of ["https://evil.example", "//evil.example", "/profile", null]) {
    expect(emailLinkTarget(next)).toBe("/lobby");
  }
});

test("unknown account errors never claim success", () => {
  expect(authErrorMessage("invalid_credentials")).toContain("do not match");
  expect(authErrorMessage(undefined)).toContain("Something went wrong");
});

test("the first name is used in greetings", () => {
  expect(firstName(" Test Person ")).toBe("Test");
  expect(firstName("")).toBeNull();
  expect(firstName(null)).toBeNull();
});

test.each([
  [4, "Good evening"],
  [5, "Good morning"],
  [12, "Good afternoon"],
  [17, "Good evening"],
])("at %i:00 the greeting is %s", (hour, greeting) => {
  expect(greetingFor(hour)).toBe(greeting);
});

describe("onboarding choices", () => {
  test("known values are kept and the field is trimmed", () => {
    expect(cleanOnboarding({ field: " Nursing ", stage: "graduate", room: "panels" })).toEqual({
      field: "Nursing",
      stage: "graduate",
      room: "panels",
    });
  });

  test("anything unknown becomes 'not chosen'", () => {
    expect(cleanOnboarding({ field: 7, stage: "admin", room: null })).toEqual({
      field: null,
      stage: null,
      room: null,
    });
    expect(cleanOnboarding({ field: "a".repeat(500) }).field).toHaveLength(MAX_FIELD_LENGTH);
  });
});
