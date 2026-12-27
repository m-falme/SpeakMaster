import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { readSupabaseConfig } from "./lib/supabase/config";

const example = readFileSync(new URL("../.env.example", import.meta.url), "utf8");
const variables = example.split("\n").filter((line) => /^[A-Z]/.test(line));

test(".env.example lists names only, never values", () => {
  expect(variables.length).toBeGreaterThan(0);
  for (const line of variables) expect(line).toMatch(/^[A-Z_]+=$/);
});

test("only the two safe Supabase values are exposed to the browser", () => {
  const publicNames = variables
    .filter((line) => line.startsWith("NEXT_PUBLIC_"))
    .map((line) => line.replace("=", ""));
  expect(publicNames).toEqual([
    "NEXT_PUBLIC_SUPABASE_URL",
    "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
  ]);

  // The same names the app asks for when they are missing.
  const missing = readSupabaseConfig({ url: undefined, publishableKey: undefined });
  for (const name of publicNames) {
    expect(missing).toHaveProperty("problem", expect.stringContaining(name));
  }
});
