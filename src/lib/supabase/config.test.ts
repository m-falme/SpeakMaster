import { describe, expect, test } from "vitest";
import { readSupabaseConfig } from "./config";

const url = "https://project.supabase.co";
const publishableKey = "sb_publishable_example";

const legacyKey = (role: string) =>
  ["header", Buffer.from(JSON.stringify({ role })).toString("base64url"), "signature"].join(".");

describe("readSupabaseConfig", () => {
  test("is ready when both public values are set", () => {
    expect(readSupabaseConfig({ url, publishableKey })).toEqual({
      ready: true,
      url,
      publishableKey,
    });
  });

  test("names every missing variable", () => {
    expect(readSupabaseConfig({ url: undefined, publishableKey: " " })).toEqual({
      ready: false,
      problem:
        "Missing NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.",
    });
    expect(readSupabaseConfig({ url, publishableKey: undefined })).toMatchObject({
      problem: "Missing NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.",
    });
  });

  test("refuses an address that is not http or https", () => {
    for (const bad of ["not a url", "javascript:alert(1)"]) {
      expect(readSupabaseConfig({ url: bad, publishableKey }).ready).toBe(false);
    }
  });

  test("refuses server-only keys but accepts an older anon key", () => {
    for (const bad of ["sb_secret_example", legacyKey("service_role")]) {
      expect(readSupabaseConfig({ url, publishableKey: bad }).ready).toBe(false);
    }
    expect(readSupabaseConfig({ url, publishableKey: legacyKey("anon") }).ready).toBe(true);
  });
});
