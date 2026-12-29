import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, expect, test } from "vitest";
import { newSession, toRow, wordColumns } from "../src/lib/sessions";

/** Runs the real migrations in a local Postgres, with stand-ins for Supabase Auth. */
const migration = (name: string) =>
  readFileSync(new URL(`./migrations/${name}.sql`, import.meta.url), "utf8");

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
    alter default privileges in schema public grant all on tables to anon, authenticated;
    insert into auth.users values ('${ANA}'), ('${BEN}');
  `);
  await db.exec(migration("20261227115803_create_profiles"));
  await db.exec(migration("20261227151535_create_practice_sessions"));
  await db.exec(migration("20261228182405_add_session_coaching"));
}, 60_000);

afterAll(() => db.close());

function as(userId: string | null, sql: string, values: unknown[] = []) {
  return db.transaction(async (tx) => {
    await tx.query("select set_config('test.user_id', $1, true)", [userId ?? ""]);
    await tx.exec(`set local role ${userId ? "authenticated" : "anon"}`);
    return tx.query<Record<string, unknown>>(sql, values);
  });
}

function makeSession(retryOf: string | null = null) {
  return newSession(
    {
      retryOf,
      field: "Business → Finance",
      interviewerId: "wanjiku-mwangi",
      difficulty: "Medium",
      limitMinutes: 15,
    },
    {
      startedAt: "2026-12-27T09:00:00.000Z",
      durationMs: 60_000,
      overrunMs: 0,
      audio: {
        speakingMs: 30_000,
        pauseCount: 2,
        pauseTotalMs: 1500,
        longestPauseMs: 900,
        volumeLevel: 55,
        volumeRangeDb: 9.5,
        pitchHz: null,
        pitchRangeSemitones: null,
      },
      transcript: [{ atMs: 0, who: "you", text: "Um, hello there" }],
      recognized: true,
    },
    { selfRating: 70, reflection: null },
  );
}

/** Saves the same columns that the server action sends. */
async function save(userId: string, session = makeSession(), change: object = {}) {
  const row = { ...toRow(session), ...wordColumns(session), user_id: userId, ...change };
  const columns = Object.keys(row);
  const values = Object.values(row).map((value) =>
    Array.isArray(value) ? JSON.stringify(value) : value,
  );
  await as(
    userId,
    `insert into practice_sessions (${columns}) values (${columns.map((_, i) => `$${i + 1}`)})
     on conflict (id) do nothing`,
    values,
  );
  return session;
}

test("a user saves a session once and reads only their own", async () => {
  const mine = await save(ANA);
  await save(ANA, mine);
  await save(BEN);
  const { rows } = await as(ANA, "select id, word_count, filler_count from practice_sessions");
  expect(rows).toEqual([{ id: mine.id, word_count: 3, filler_count: 1 }]);
});

test("a session cannot be saved for someone else, or while signed out", async () => {
  await expect(save(ANA, makeSession(), { user_id: BEN })).rejects.toThrow(/row-level security/);
  await expect(as(null, "select * from practice_sessions")).rejects.toThrow(/permission denied/);
});

test("the words can be corrected, but not the sound measures or the rating", async () => {
  const { id } = await save(ANA);
  const change = (set: string, who = ANA) =>
    as(who, `update practice_sessions set ${set} where id = '${id}'`);

  const words = await change("transcript = '[]', word_count = null, corrected_at = now()");
  expect(words.affectedRows).toBe(1);
  expect((await change("word_count = 9", BEN)).affectedRows).toBe(0);
  for (const locked of ["pause_count = 0", "pitch_hz = 200", "duration_ms = 1", "self_rating = 100"]) {
    await expect(change(locked)).rejects.toThrow(/permission denied/);
  }
  await expect(change(`user_id = '${BEN}'`)).rejects.toThrow(/permission denied/);
});

test("coaching is kept with the session, and only its owner can change it", async () => {
  const { id } = await save(ANA);
  const coach = (who: string, value: string) =>
    as(who, "update practice_sessions set coaching = $1 where id = $2", [value, id]);

  const coaching = { source: "rules", summary: "Slow down.", strengths: [], fixes: [] };
  expect((await coach(BEN, JSON.stringify(coaching))).affectedRows).toBe(0);
  expect((await coach(ANA, JSON.stringify(coaching))).affectedRows).toBe(1);
  const read = (who: string) =>
    as(who, "select coaching from practice_sessions where id = $1", [id]);
  expect((await read(ANA)).rows).toEqual([{ coaching }]);
  expect((await read(BEN)).rows).toEqual([]);
  await expect(coach(ANA, '"text"')).rejects.toThrow(/check constraint/);
});

test("a retry can only point to the same person's session", async () => {
  const first = await save(ANA);
  const again = await save(ANA, makeSession(first.id));
  await expect(save(BEN, makeSession(first.id))).rejects.toThrow(/foreign key/);

  await db.exec(`delete from practice_sessions where id = '${first.id}'`);
  const { rows } = await as(
    ANA,
    `select retry_of, user_id from practice_sessions where id = '${again.id}'`,
  );
  expect(rows).toEqual([{ retry_of: null, user_id: ANA }]);
});

test("impossible values are refused", async () => {
  for (const change of [
    { self_rating: 101 },
    { limit_minutes: 45 },
    { difficulty: "Extreme" },
    { transcript: "{}" },
    { duration_ms: -1 },
  ]) {
    await expect(save(ANA, makeSession(), change)).rejects.toThrow(/check constraint/);
  }
});

test("nobody can delete a row, and deleting the account removes them all", async () => {
  await expect(as(BEN, "delete from practice_sessions")).rejects.toThrow(/permission denied/);
  await db.exec(`delete from auth.users where id = '${BEN}'`);
  const { rows } = await db.query(`select 1 from practice_sessions where user_id = '${BEN}'`);
  expect(rows).toEqual([]);
});
