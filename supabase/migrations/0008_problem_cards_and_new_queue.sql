-- Hybrid spaced repetition + a real "new card" queue.
--
-- (1) A `cards` row can now schedule EITHER a knowledge unit (flip review) OR an
--     exercise (re-solve a DSA problem from memory). Exactly one ref is set.
-- (2) New knowledge cards stop being born "due": existing seeded cards are reset
--     to unscheduled (due_at = null) so the session engine can introduce them at a
--     capped rate instead of dumping all 324 into review on day one.

alter table cards alter column unit_id drop not null;
alter table cards drop constraint if exists cards_unit_id_key;

alter table cards add column if not exists exercise_id uuid references exercises (id) on delete cascade;

-- Exactly one of (unit_id, exercise_id) must be set.
alter table cards
  add constraint cards_single_ref check (num_nonnulls(unit_id, exercise_id) = 1);

-- One card per unit / per exercise. Full unique constraints (not partial indexes)
-- so supabase upsert(onConflict) works; Postgres treats NULLs as distinct, so the
-- many null unit_ids (problem cards) and null exercise_ids (knowledge cards) don't
-- collide.
alter table cards add constraint cards_unit_id_key unique (unit_id);
alter table cards add constraint cards_exercise_id_key unique (exercise_id);
create index if not exists cards_exercise_idx on cards (exercise_id);

-- Knowledge cards become "new" (unscheduled) again; they enter review gradually.
update cards set due_at = null, fsrs_state = '{}'::jsonb, last_grade = null
  where unit_id is not null;
