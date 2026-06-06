-- Corrective: migration 0008 intended `cards` to carry unique(unit_id) and
-- unique(exercise_id) (so supabase upsert(onConflict) works for the hybrid-SR
-- card seed), but in the live DB those constraints were absent — only the
-- foreign keys and the single-ref CHECK survived. Restore them. Verified: 324
-- unit-cards, 0 exercise-cards, no duplicate refs, so the adds succeed cleanly.
alter table cards drop constraint if exists cards_unit_id_key;
alter table cards add constraint cards_unit_id_key unique (unit_id);

alter table cards drop constraint if exists cards_exercise_id_key;
alter table cards add constraint cards_exercise_id_key unique (exercise_id);
