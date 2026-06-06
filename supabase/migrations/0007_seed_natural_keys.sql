-- Natural-key uniqueness so the seed is idempotent without ever deleting
-- knowledge_units (which would cascade-wipe FSRS cards/schedules). One lesson per
-- competency; one knowledge unit per (competency, type, front).
alter table lessons
  add constraint lessons_competency_unique unique (competency_id);

alter table knowledge_units
  add constraint knowledge_units_natural_key unique (competency_id, type, front);
