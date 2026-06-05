-- Recall — migration 0003: relax complexity_checks.
-- A complexity check can be logged against a problem before an attempt row
-- exists, so attempt_id is made nullable and a direct problem_id link is added.

alter table complexity_checks
  alter column attempt_id drop not null;

alter table complexity_checks
  add column if not exists problem_id uuid references problems (id) on delete cascade;
