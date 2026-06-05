-- Recall — migration 0002: sessions.items.
-- The composed session items are stored as jsonb here. 0001 only had the legacy
-- item_ids uuid[] / skips columns, which the app no longer reads or writes.
-- Guarded with IF NOT EXISTS so it is safe against an already-migrated DB.

alter table sessions
  add column if not exists items jsonb not null default '[]'::jsonb;
