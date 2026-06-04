-- Recall — initial schema (PRD §14).
-- Single-tenant (self). Access is server-only via the service role, so RLS is
-- left disabled for P0; add policies before any multi-user step.

create extension if not exists "pgcrypto";

-- ── Enums ────────────────────────────────────────────────────────────────
create type difficulty as enum ('Easy', 'Medium', 'Hard');
create type recall_grade as enum ('Again', 'Hard', 'Good', 'Easy');
create type card_ref_type as enum ('problem', 'flashcard');
create type flashcard_type as enum ('trigger', 'template', 'complexity', 'pitfall');
create type error_class as enum ('TLE', 'WA', 'RE', 'CE', 'concept', 'complexity-miss');
create type session_status as enum ('active', 'complete');
create type hint_tier as enum ('approach', 'nudge', 'hint', 'solution');

-- ── Core catalog ─────────────────────────────────────────────────────────
create table patterns (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  slug          text not null unique,
  lesson_md     text not null default '',
  template_code text not null default '',
  trigger       text not null default '',
  time_cx       text not null default '',
  space_cx      text not null default '',
  created_at    timestamptz not null default now()
);

create table problems (
  id                 uuid primary key default gen_random_uuid(),
  lc_slug            text not null unique,
  lc_question_id     text,
  title              text not null,
  difficulty         difficulty not null,
  primary_pattern_id uuid references patterns (id) on delete set null,
  topic_tags         text[] not null default '{}',
  description_md     text,
  constraints_md     text,
  starter_code       text,
  created_at         timestamptz not null default now()
);

create table sheets (
  id   uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique
);

create table sheet_problems (
  sheet_id   uuid not null references sheets (id) on delete cascade,
  problem_id uuid not null references problems (id) on delete cascade,
  position   int not null default 0,
  primary key (sheet_id, problem_id)
);

-- ── Capture / struggle ───────────────────────────────────────────────────
create table attempts (
  id               uuid primary key default gen_random_uuid(),
  problem_id       uuid not null references problems (id) on delete cascade,
  code             text,
  verdict          text,
  runtime_pct      numeric,
  mem_pct          numeric,
  submission_count int not null default 1,
  duration_s       int not null default 0,
  hints_used       int not null default 0,
  hint_level       hint_tier,
  unaided          boolean not null default true,
  created_at       timestamptz not null default now()
);

create table approaches (
  id         uuid primary key default gen_random_uuid(),
  attempt_id uuid references attempts (id) on delete cascade,
  problem_id uuid not null references problems (id) on delete cascade,
  text       text not null default '',
  invariant  text not null default '',
  validated  boolean,
  gap        text,
  created_at timestamptz not null default now()
);

create table complexity_checks (
  id            uuid primary key default gen_random_uuid(),
  attempt_id    uuid not null references attempts (id) on delete cascade,
  claimed_time  text,
  claimed_space text,
  actual_time   text,
  actual_space  text,
  ok            boolean,
  created_at    timestamptz not null default now()
);

create table errors (
  id         uuid primary key default gen_random_uuid(),
  problem_id uuid references problems (id) on delete cascade,
  attempt_id uuid references attempts (id) on delete set null,
  class      error_class not null,
  tag        text,
  detail     text,
  resolved   boolean not null default false,
  created_at timestamptz not null default now()
);

-- ── Retrieval / FSRS ─────────────────────────────────────────────────────
create table flashcards (
  id         uuid primary key default gen_random_uuid(),
  pattern_id uuid not null references patterns (id) on delete cascade,
  type       flashcard_type not null,
  front      text not null,
  back       text not null,
  created_at timestamptz not null default now()
);

create table cards (
  id         uuid primary key default gen_random_uuid(),
  ref_type   card_ref_type not null,
  ref_id     uuid not null,
  fsrs_state jsonb not null default '{}'::jsonb,
  last_grade recall_grade,
  due_at     timestamptz,
  created_at timestamptz not null default now(),
  unique (ref_type, ref_id)
);

create table notes (
  problem_id     uuid primary key references problems (id) on delete cascade,
  recall_trigger text,
  invariant      text,
  time_cx        text,
  space_cx       text,
  updated_at     timestamptz not null default now()
);

-- ── Sessions ─────────────────────────────────────────────────────────────
create table sessions (
  id              uuid primary key default gen_random_uuid(),
  date            date not null unique,
  item_ids        uuid[] not null default '{}',
  completed_count int not null default 0,
  status          session_status not null default 'active',
  skips           jsonb not null default '[]'::jsonb,
  created_at      timestamptz not null default now()
);

-- ── Singletons ───────────────────────────────────────────────────────────
create table settings (
  id   boolean primary key default true,
  data jsonb not null default '{}'::jsonb,
  constraint settings_singleton check (id)
);

create table lc_session (
  id            boolean primary key default true,
  enc_session   text,        -- encrypted LEETCODE_SESSION
  enc_csrf      text,        -- encrypted csrftoken
  validated_at  timestamptz,
  constraint lc_session_singleton check (id)
);

-- ── Indexes ──────────────────────────────────────────────────────────────
create index problems_primary_pattern_idx on problems (primary_pattern_id);
create index attempts_problem_idx on attempts (problem_id);
create index errors_problem_idx on errors (problem_id);
create index cards_due_idx on cards (due_at);
create index sheet_problems_sheet_idx on sheet_problems (sheet_id);
