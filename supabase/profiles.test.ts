import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { CAREER_STAGES, FIRST_ROOMS } from "../src/lib/profile";

/** Runs the real migration in a local Postgres, with stand-ins for Supabase Auth. */
const MIGRATION = readFileSync(
  new URL("./migrations/20261227000000_create_profiles.sql", import.meta.url),
  "utf8",
);
const ANA = "00000000-0000-4000-8000-000000000001";
const BEN = "00000000-0000-4000-8000-000000000002";

let db: PGlite;

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    create role anon;
    create role authenticated;
    create schema auth;
    grant usage on schema auth to anon, authenticated;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable
      as $$ select nullif(current_setting('test.user_id', true), '')::uuid $$;
    -- Supabase grants new public tables to both roles, so the test does too.
    alter default privileges in schema public grant all on tables to anon, authenticated;
    insert into auth.users values ('${ANA}'), ('${BEN}');
  `);
  await db.exec(MIGRATION);
}, 60_000);

afterAll(() => db.close());

/** Runs one statement as a signed-in user, or as a signed-out visitor. */
function as(userId: string | null, sql: string) {
  return db.transaction(async (tx) => {
    await tx.query("select set_config('test.user_id', $1, true)", [userId ?? ""]);
    await tx.exec(`set local role ${userId ? "authenticated" : "anon"}`);
    return tx.query<Record<string, unknown>>(sql);
  });
}

describe("profiles", () => {
  test("a user can create, read, and update their own row", async () => {
    await as(ANA, `insert into profiles (id, field) values ('${ANA}', 'Computing')`);
    await as(BEN, `insert into profiles (id, field) values ('${BEN}', 'Business')`);
    await as(ANA, `update profiles set career_stage = 'student' where id = '${ANA}'`);

    const { rows } = await as(ANA, "select id, field, career_stage from profiles");
    expect(rows).toEqual([{ id: ANA, field: "Computing", career_stage: "student" }]);
  });

  test("a user cannot change or take over another row", async () => {
    const change = await as(ANA, `update profiles set field = 'Taken' where id = '${BEN}'`);
    expect(change.affectedRows).toBe(0);
    const { rows } = await as(BEN, "select field from profiles");
    expect(rows).toEqual([{ field: "Business" }]);

    await expect(
      as(ANA, `update profiles set id = '${BEN}' where id = '${ANA}'`),
    ).rejects.toThrow(/row-level security/);
  });

  test("a user cannot create a row for someone else", async () => {
    const stranger = "00000000-0000-4000-8000-000000000003";
    await db.exec(`insert into auth.users values ('${stranger}')`);
    await expect(
      as(ANA, `insert into profiles (id) values ('${stranger}')`),
    ).rejects.toThrow(/row-level security/);
  });

  test("signed-out visitors are refused, and nobody can delete", async () => {
    await expect(as(null, "select * from profiles")).rejects.toThrow(/permission denied/);
    await expect(as(ANA, "delete from profiles")).rejects.toThrow(/permission denied/);
  });

  test("the database accepts every choice the onboarding screen offers", async () => {
    for (const { id } of CAREER_STAGES) {
      await as(ANA, `update profiles set career_stage = '${id}' where id = '${ANA}'`);
    }
    for (const { id } of FIRST_ROOMS) {
      await as(ANA, `update profiles set preferred_room = '${id}' where id = '${ANA}'`);
    }
    await expect(
      as(ANA, `update profiles set career_stage = 'admin' where id = '${ANA}'`),
    ).rejects.toThrow(/check constraint/);
  });

  test("updated_at moves forward on every change", async () => {
    await db.exec(`update profiles set updated_at = now() where id = '${ANA}'`);
    const read = async () =>
      (await as(ANA, "select updated_at > created_at as moved from profiles")).rows[0];
    await as(ANA, `update profiles set field = 'Nursing' where id = '${ANA}'`);
    expect(await read()).toEqual({ moved: true });
  });

  test("deleting the account deletes the profile", async () => {
    await db.exec(`delete from auth.users where id = '${BEN}'`);
    const { rows } = await db.query(`select id from profiles where id = '${BEN}'`);
    expect(rows).toEqual([]);
  });
});
