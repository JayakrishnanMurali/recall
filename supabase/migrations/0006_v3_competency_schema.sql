-- Recall v3 — the Pivot (PRD v3 §12).
-- v2 was a LeetCode/DSA OS keyed on the Pattern. v3 is a competency-centric
-- Senior Engineer Interview OS: the spine is tracks → modules → competencies →
-- knowledge_units (FSRS cards) + exercises (evidence). Readiness rolls up three
-- tiers (competency → track → company). DSA becomes one of eleven tracks.
--
-- Owner decisions: FRESH competency schema (retire `patterns`), CLEAN-SLATE reset
-- (no row migration), full depth on every track. This migration drops all v2
-- catalog/evidence tables and rebuilds. Only `lc_session` (LeetCode auth) and
-- `settings` (repurposed singleton jsonb) survive.
--
-- Single-tenant (self): access is server-only via the service role, RLS stays
-- disabled for P0 as in v2 — add policies before any multi-user step.

create extension if not exists "pgcrypto";

-- ── Drop v2 catalog + evidence (clean slate) ───────────────────────────────
drop table if exists problem_companies cascade;
drop table if exists sheet_problems   cascade;
drop table if exists complexity_checks cascade;
drop table if exists approaches        cascade;
drop table if exists errors            cascade;
drop table if exists notes             cascade;
drop table if exists attempts          cascade;
drop table if exists cards             cascade;
drop table if exists flashcards        cascade;
drop table if exists mocks             cascade;
drop table if exists sessions          cascade;
drop table if exists problems          cascade;
drop table if exists sheets            cascade;
drop table if exists patterns          cascade;
drop table if exists companies         cascade;

-- Enums whose values/shape change. (Keep difficulty, recall_grade,
-- session_status, hint_tier — still valid.)
drop type if exists card_ref_type   cascade;
drop type if exists flashcard_type  cascade;
drop type if exists error_class     cascade;
drop type if exists company_recency cascade;

-- ── New enums ──────────────────────────────────────────────────────────────
create type track_kind      as enum ('mastery', 'signal');                 -- signal = completion/outcome tracks (Resume, Networking, Mocks)
create type plan_phase       as enum ('foundations', 'intermediate', 'advanced', 'execution');
create type unit_type        as enum ('concept', 'trigger', 'template', 'tradeoff', 'fact', 'story');
create type exercise_kind    as enum ('dsa-problem', 'design-prompt', 'machine-coding', 'drill', 'explain', 'behavioral');
create type attempt_verdict  as enum ('Accepted', 'WrongAnswer', 'TLE', 'RE', 'CE', 'Pending', 'Graded', 'Skipped');
create type grade_verdict    as enum ('no-hire', 'lean-no', 'lean-hire', 'hire', 'strong-hire');
create type error_class      as enum ('TLE', 'WA', 'RE', 'CE', 'concept', 'complexity-miss', 'design-gap', 'story-gap');
create type mock_type        as enum ('coding', 'fe-design', 'sys-design', 'behavioral');
create type company_band     as enum ('ready', 'close', 'out-of-reach');

-- ── Graph spine: tracks → modules → competencies → lessons ─────────────────
create table tracks (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique,
  name        text not null,
  kind        track_kind not null default 'mastery',
  blurb       text not null default '',          -- "what it proves"
  position    int not null default 0,
  created_at  timestamptz not null default now()
);

create table modules (
  id          uuid primary key default gen_random_uuid(),
  track_id    uuid not null references tracks (id) on delete cascade,
  slug        text not null,
  name        text not null,
  phase       plan_phase not null default 'foundations',
  position    int not null default 0,
  created_at  timestamptz not null default now(),
  unique (track_id, slug)
);

create table competencies (
  id           uuid primary key default gen_random_uuid(),
  track_id     uuid not null references tracks (id) on delete cascade,
  module_id    uuid references modules (id) on delete set null,
  slug         text not null unique,             -- global slug (company weight vectors reference it)
  name         text not null,
  description  text not null default '',
  min_evidence int not null default 3,           -- evidence count required for "ready"
  weight       numeric not null default 1,       -- intra-track coverage weight
  position     int not null default 0,
  created_at   timestamptz not null default now()
);

create table lessons (
  id            uuid primary key default gen_random_uuid(),
  competency_id uuid not null references competencies (id) on delete cascade,
  body_md       text not null default '',
  template_code text not null default '',        -- DSA skeleton / machine-coding starter
  pitfalls_md   text not null default '',
  updated_at    timestamptz not null default now()
);

-- ── Memory atoms (generalised flashcards) + unified FSRS ───────────────────
create table knowledge_units (
  id            uuid primary key default gen_random_uuid(),
  competency_id uuid not null references competencies (id) on delete cascade,
  type          unit_type not null,
  front         text not null,
  back          text not null,
  source_error  uuid,                             -- nullable: grown from the Error Engine
  created_at    timestamptz not null default now()
);

-- One ref path, one queue, one scheduler. Stories that need a recall card get a
-- paired knowledge_units row of type='story' — never a second polymorphic ref.
create table cards (
  id         uuid primary key default gen_random_uuid(),
  unit_id    uuid not null references knowledge_units (id) on delete cascade,
  fsrs_state jsonb not null default '{}'::jsonb,  -- ts-fsrs Card (shape unchanged from v2)
  last_grade recall_grade,
  due_at     timestamptz,
  created_at timestamptz not null default now(),
  unique (unit_id)
);

-- ── Proving: exercises → attempts → graders ────────────────────────────────
create table exercises (
  id             uuid primary key default gen_random_uuid(),
  competency_id  uuid not null references competencies (id) on delete cascade,
  kind           exercise_kind not null,
  slug           text not null unique,            -- lc_slug for dsa-problem; synthetic otherwise
  title          text not null,
  difficulty     difficulty,                      -- nullable for non-DSA
  prompt_md      text not null default '',
  constraints_md text not null default '',
  ref_lc_slug    text,                            -- DSA only: LeetCode slug for sync
  topic_tags     text[] not null default '{}',
  est_minutes    int not null default 25,         -- timeline sizing input
  created_at     timestamptz not null default now()
);

create table attempts (
  id            uuid primary key default gen_random_uuid(),
  exercise_id   uuid not null references exercises (id) on delete cascade,
  payload       jsonb not null default '{}'::jsonb,  -- {code} | {answer} | {star} | {buildUrl}
  verdict       attempt_verdict not null default 'Pending',
  runtime_pct   numeric,
  mem_pct       numeric,
  duration_s    int not null default 0,
  hints_used    int not null default 0,
  hint_level    hint_tier,
  unaided       boolean not null default true,
  created_at    timestamptz not null default now()
);

create table approaches (
  id          uuid primary key default gen_random_uuid(),
  attempt_id  uuid references attempts (id) on delete cascade,
  exercise_id uuid not null references exercises (id) on delete cascade,
  text        text not null default '',
  invariant   text not null default '',
  validated   boolean,
  gap         text,
  created_at  timestamptz not null default now()
);

create table complexity_checks (
  id            uuid primary key default gen_random_uuid(),
  attempt_id    uuid references attempts (id) on delete cascade,
  exercise_id   uuid not null references exercises (id) on delete cascade,
  claimed_time  text,
  claimed_space text,
  actual_time   text,
  actual_space  text,
  ok            boolean,
  created_at    timestamptz not null default now()
);

create table design_grades (
  id          uuid primary key default gen_random_uuid(),
  attempt_id  uuid not null references attempts (id) on delete cascade,
  scores      jsonb not null default '{}'::jsonb,  -- {requirements:0-5, dataFlow:0-5, ...}
  verdict     grade_verdict,
  biggest_gap text,
  created_at  timestamptz not null default now()
);

create table stories (
  id            uuid primary key default gen_random_uuid(),
  competency_id uuid references competencies (id) on delete set null,
  unit_id       uuid references knowledge_units (id) on delete set null,  -- the recall card
  title         text not null,
  themes        text[] not null default '{}',     -- conflict|leadership|failure|scope|impact
  situation     text not null default '',
  task          text not null default '',
  action        text not null default '',
  result        text not null default '',
  last_score    jsonb,                             -- last clipboard dimension scores
  updated_at    timestamptz not null default now()
);

-- ── Targets, plan, sessions, snapshots, errors ─────────────────────────────
create table companies (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique,
  name        text not null,
  loop        jsonb not null default '[]'::jsonb,  -- ordered rounds [{name, type}]
  weights     jsonb not null default '{}'::jsonb,  -- {trackSlug|competencySlug: 0..1}
  hard_gates  jsonb not null default '{}'::jsonb,  -- {trackSlug: minScore} — caps readiness
  is_target   boolean not null default false,
  execution   boolean not null default false,      -- Execution mode toggle
  created_at  timestamptz not null default now()
);

create table mocks (
  id           uuid primary key default gen_random_uuid(),
  type         mock_type not null,
  company_id   uuid references companies (id) on delete set null,
  scheduled_at timestamptz,
  outcome      jsonb not null default '{}'::jsonb,  -- {score, perRound[], verdict}
  notes        text,
  created_at   timestamptz not null default now()
);

create table plan (
  id          uuid primary key default gen_random_uuid(),
  goal_date   date not null,
  targets     text[] not null default '{}',        -- company slugs
  created_at  timestamptz not null default now()
);

create table plan_phases (
  id        uuid primary key default gen_random_uuid(),
  plan_id   uuid not null references plan (id) on delete cascade,
  phase     plan_phase not null,
  starts_on date not null,
  ends_on   date not null,
  focus     jsonb not null default '{}'::jsonb,     -- {trackSlug: emphasisWeight}
  unique (plan_id, phase)
);

create table sessions (
  id              uuid primary key default gen_random_uuid(),
  date            date not null unique,
  minutes_budget  int not null default 75,
  items           jsonb not null default '[]'::jsonb,  -- ComposedItem[]
  completed_count int not null default 0,
  status          session_status not null default 'active',
  created_at      timestamptz not null default now()
);

create table readiness_snapshots (
  id          uuid primary key default gen_random_uuid(),
  taken_at    timestamptz not null default now(),
  overall     int not null,
  per_track   jsonb not null default '{}'::jsonb,   -- {trackSlug: score}
  per_company jsonb not null default '{}'::jsonb    -- {companySlug: {score, band, blocker}}
);

create table errors (
  id          uuid primary key default gen_random_uuid(),
  track_id    uuid references tracks (id) on delete set null,
  exercise_id uuid references exercises (id) on delete set null,
  attempt_id  uuid references attempts (id) on delete set null,
  class       error_class not null,
  tag         text,
  detail      text,
  resolved    boolean not null default false,
  created_at  timestamptz not null default now()
);

-- ── Scaffold-only (content lands in P1/P2) ─────────────────────────────────
create table resume_versions (
  id         uuid primary key default gen_random_uuid(),
  body_md    text not null default '',
  bullets    jsonb not null default '[]'::jsonb,
  last_score jsonb,
  created_at timestamptz not null default now()
);

create table contacts (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  company_id uuid references companies (id) on delete set null,
  warmth     int not null default 0,
  last_touch timestamptz,
  next_touch timestamptz,
  created_at timestamptz not null default now()
);

-- ── Repurpose surviving settings singleton (no schema change, fresh data) ──
-- settings.data jsonb now carries goalDate, targets, capacityMinutes, retention,
-- gate budgets, validation LLM, editor prefs, per-track config.
truncate table settings;

-- ── Indexes ────────────────────────────────────────────────────────────────
create index modules_track_idx          on modules (track_id);
create index competencies_track_idx     on competencies (track_id);
create index competencies_slug_idx      on competencies (slug);
create index lessons_competency_idx     on lessons (competency_id);
create index knowledge_units_comp_idx   on knowledge_units (competency_id);
create index cards_due_idx              on cards (due_at);
create index cards_unit_idx             on cards (unit_id);
create index exercises_competency_idx   on exercises (competency_id);
create index exercises_lc_slug_idx      on exercises (ref_lc_slug);
create index attempts_exercise_idx      on attempts (exercise_id);
create index approaches_exercise_idx    on approaches (exercise_id);
create index errors_track_idx           on errors (track_id);
create index stories_competency_idx     on stories (competency_id);
create index readiness_snapshots_at_idx on readiness_snapshots (taken_at);
