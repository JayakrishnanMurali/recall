-- Curated "Go deeper" resources per lesson (PRD §05 learning layer). Each entry
-- is { kind: 'video'|'visualization'|'article'|'docs'|'editorial', label, url }.
-- Static, hand-curated links (no AI generation) surfaced under the lesson so a
-- competency is something to LEARN from, not just drill — the app stays the
-- single source of truth instead of bouncing the user to unguided search.
alter table lessons
  add column if not exists resources jsonb not null default '[]'::jsonb;
