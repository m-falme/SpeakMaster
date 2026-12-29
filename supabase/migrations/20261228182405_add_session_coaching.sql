-- The coaching shown on a session's report, kept so it is written only once.
-- Null until it is written, and again after the transcript is corrected.

alter table public.practice_sessions
  add column coaching jsonb check (
    jsonb_typeof(coaching) = 'object' and char_length(coaching::text) <= 10000
  );

-- The policies on this table already limit every read and update to the
-- user's own rows. This adds the one column they may also change.
grant update (coaching) on public.practice_sessions to authenticated;
