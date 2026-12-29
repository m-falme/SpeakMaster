-- One row for each finished practice session: its settings, measurements,
-- transcript, and self-rating. Raw audio and video are never stored anywhere.
-- Lines quoted from a CV or job description are left out of the transcript.

create table public.practice_sessions (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  -- Other rooms are added in later slices.
  room text not null default 'interview' check (room in ('interview')),
  retry_of uuid,

  field text not null check (char_length(field) between 1 and 160),
  interviewer_id text not null check (char_length(interviewer_id) between 1 and 60),
  difficulty text not null check (difficulty in ('Easy', 'Medium', 'Hard')),
  limit_minutes smallint not null check (limit_minutes between 5 and 30),
  started_at timestamptz not null,

  -- Measured from the sound. A corrected transcript never changes these.
  duration_ms integer not null check (duration_ms >= 0),
  overrun_ms integer not null check (overrun_ms >= 0),
  speaking_ms integer not null check (speaking_ms >= 0),
  pause_count integer not null check (pause_count >= 0),
  pause_total_ms integer not null check (pause_total_ms >= 0),
  longest_pause_ms integer not null check (longest_pause_ms >= 0),
  volume_level real check (volume_level between 0 and 100),
  volume_range_db real check (volume_range_db >= 0),
  pitch_hz real check (pitch_hz > 0),
  pitch_range_semitones real check (pitch_range_semitones >= 0),

  -- Measured from the words. Null when the transcript is missing or incomplete.
  transcript jsonb not null check (
    jsonb_typeof(transcript) = 'array' and char_length(transcript::text) <= 250000
  ),
  recognized boolean not null,
  word_count integer check (word_count >= 0),
  words_per_minute real check (words_per_minute >= 0),
  filler_count integer check (filler_count >= 0),
  fillers_per_minute real check (fillers_per_minute >= 0),
  corrected_at timestamptz,

  self_rating smallint not null check (self_rating between 0 and 100),
  reflection text check (char_length(reflection) <= 200),

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  -- A retry can only point to an earlier session of the same person.
  unique (id, user_id),
  foreign key (retry_of, user_id)
    references public.practice_sessions (id, user_id) on delete set null (retry_of)
);

create index practice_sessions_by_user on public.practice_sessions (user_id, started_at desc);
create index practice_sessions_by_retry on public.practice_sessions (retry_of, user_id);

alter table public.practice_sessions enable row level security;

-- Signed-out visitors get nothing. Signed-in users reach only their own rows,
-- and after saving they can change only the transcript and its word measures.
revoke all on public.practice_sessions from anon, authenticated;
grant select, insert on public.practice_sessions to authenticated;
grant update (
  transcript, word_count, words_per_minute, filler_count, fillers_per_minute, corrected_at
) on public.practice_sessions to authenticated;

create policy "Users can read their own sessions"
  on public.practice_sessions for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can save their own sessions"
  on public.practice_sessions for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can correct their own sessions"
  on public.practice_sessions for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create trigger practice_sessions_set_updated_at
  before update on public.practice_sessions
  for each row execute function public.set_updated_at();
