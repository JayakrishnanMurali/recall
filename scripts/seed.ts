/**
 * Generates idempotent seed SQL from the authored seed modules. Emits to
 * stdout so it can be applied via the Supabase MCP / psql:
 *   node_modules/.bin/tsx scripts/seed.ts > /tmp/seed.sql
 * Upserts on natural keys (slug / lc_slug), so re-running is safe.
 */
import { seedPatterns } from "../lib/seed/patterns"
import { seedProblems, seedSheets } from "../lib/seed/sheets"

/** SQL string literal with single quotes escaped (newlines are literal-safe). */
const q = (value: string) => `'${value.replace(/'/g, "''")}'`
const arr = (values: string[]) => `ARRAY[${values.map(q).join(", ")}]::text[]`

const lines: string[] = []

lines.push("-- patterns")
for (const p of seedPatterns) {
  lines.push(
    `insert into patterns (name, slug, lesson_md, template_code, trigger, time_cx, space_cx) values (` +
      `${q(p.name)}, ${q(p.slug)}, ${q(p.lessonMarkdown)}, ${q(p.templateCode)}, ${q(p.trigger)}, ${q(p.complexity.time)}, ${q(p.complexity.space)})` +
      ` on conflict (slug) do update set name = excluded.name, lesson_md = excluded.lesson_md, template_code = excluded.template_code, trigger = excluded.trigger, time_cx = excluded.time_cx, space_cx = excluded.space_cx;`,
  )
}

lines.push("-- problems")
for (const p of seedProblems) {
  const patternRef = `(select id from patterns where slug = ${q(p.primaryPatternSlug)})`
  lines.push(
    `insert into problems (lc_slug, lc_question_id, title, difficulty, primary_pattern_id, topic_tags) values (` +
      `${q(p.lcSlug)}, ${p.lcQuestionId ? q(p.lcQuestionId) : "null"}, ${q(p.title)}, ${q(p.difficulty)}::difficulty, ${patternRef}, ${arr(p.topicTags)})` +
      ` on conflict (lc_slug) do update set title = excluded.title, difficulty = excluded.difficulty, primary_pattern_id = excluded.primary_pattern_id, topic_tags = excluded.topic_tags;`,
  )
}

lines.push("-- sheets")
for (const s of seedSheets) {
  lines.push(
    `insert into sheets (name, slug) values (${q(s.name)}, ${q(s.slug)})` +
      ` on conflict (slug) do update set name = excluded.name;`,
  )
}

lines.push("-- sheet membership")
for (const s of seedSheets) {
  s.problemSlugs.forEach((slug, position) => {
    lines.push(
      `insert into sheet_problems (sheet_id, problem_id, position) values (` +
        `(select id from sheets where slug = ${q(s.slug)}), (select id from problems where lc_slug = ${q(slug)}), ${position})` +
        ` on conflict (sheet_id, problem_id) do update set position = excluded.position;`,
    )
  })
}

console.log(lines.join("\n"))
