-- Recall — migration 0004: mocks.
-- Timed mock-interview results. The difficulty-weighted score is computed
-- server-side (app/api/mock) and blended into readiness in app/api/stats.

create table if not exists mocks (
  id            uuid primary key default gen_random_uuid(),
  created_at    timestamptz not null default now(),
  duration_s    int not null default 0,
  time_used_s   int not null default 0,
  problem_count int not null default 0,
  solved_count  int not null default 0,
  score         int not null default 0,
  details       jsonb not null default '[]'::jsonb
);
