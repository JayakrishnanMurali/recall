-- ============================================================================
-- Per-user data isolation + Row Level Security (multi-tenant auth).
--
-- Catalog tables (tracks…companies) stay GLOBAL: authenticated users may read;
-- only the service role (seed) writes. Progress tables get
-- `user_id uuid not null default auth.uid()` and own-row RLS, so the auth client
-- auto-stamps the owner on insert and only ever sees that user's rows.
--
-- Progress data is reset here (pre-authorized) so the NOT NULL user_id is clean.
-- Cards stop being seeded globally; they're created per-user, lazily, by the
-- session composer.
-- ============================================================================

-- 0) Clean slate for the per-user columns.
truncate table
  cards, attempts, approaches, complexity_checks, design_grades,
  errors, sessions, readiness_snapshots, plan_phases, plan,
  mocks, stories, settings, lc_session, resume_versions, contacts
  cascade;

-- 1) Catalog: enable RLS, authenticated may read. (Service role bypasses RLS, so
--    the seed still writes.)
do $$
declare t text;
begin
  foreach t in array array['tracks','modules','competencies','lessons','knowledge_units','exercises','companies']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists %I on public.%I', t || '_auth_read', t);
    execute format('create policy %I on public.%I for select using (auth.uid() is not null)', t || '_auth_read', t);
  end loop;
end $$;

-- 2) Per-user tables: user_id (defaults to the caller) + own-row RLS for all ops.
do $$
declare t text;
begin
  foreach t in array array['cards','attempts','approaches','complexity_checks','design_grades','errors','sessions','readiness_snapshots','plan','plan_phases','mocks','stories','resume_versions','contacts']
  loop
    execute format('alter table public.%I add column if not exists user_id uuid not null default auth.uid() references auth.users(id) on delete cascade', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists %I on public.%I', t || '_own', t);
    execute format('create policy %I on public.%I for all using (user_id = auth.uid()) with check (user_id = auth.uid())', t || '_own', t);
    execute format('create index if not exists %I on public.%I (user_id)', t || '_user_idx', t);
  end loop;
end $$;

-- 3) cards: uniqueness is now per-user (a unit/exercise has one card PER user).
alter table public.cards drop constraint if exists cards_unit_id_key;
alter table public.cards drop constraint if exists cards_exercise_id_key;
alter table public.cards add constraint cards_user_unit_key unique (user_id, unit_id);
alter table public.cards add constraint cards_user_exercise_key unique (user_id, exercise_id);

-- 4) sessions: one session per (user, date).
alter table public.sessions drop constraint if exists sessions_date_key;
alter table public.sessions add constraint sessions_user_date_key unique (user_id, date);

-- 5) settings: the id=true singleton becomes one row PER user.
alter table public.settings drop column if exists id;
alter table public.settings add column if not exists user_id uuid not null default auth.uid() references auth.users(id) on delete cascade;
alter table public.settings add primary key (user_id);
alter table public.settings enable row level security;
drop policy if exists settings_own on public.settings;
create policy settings_own on public.settings for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- 6) lc_session: same — the encrypted LeetCode cookie is now per user.
alter table public.lc_session drop column if exists id;
alter table public.lc_session add column if not exists user_id uuid not null default auth.uid() references auth.users(id) on delete cascade;
alter table public.lc_session add primary key (user_id);
alter table public.lc_session enable row level security;
drop policy if exists lc_session_own on public.lc_session;
create policy lc_session_own on public.lc_session for all using (user_id = auth.uid()) with check (user_id = auth.uid());
