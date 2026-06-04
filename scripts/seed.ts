/**
 * Seeds Supabase from the authored seed modules (patterns, problems, sheets).
 * Idempotent — upserts on natural keys. Run with:
 *   node_modules/.bin/tsx scripts/seed.ts
 */
import ws from "ws"
import { createClient } from "@supabase/supabase-js"
import { seedPatterns } from "../lib/seed/patterns"
import { seedProblems, seedSheets } from "../lib/seed/sheets"

process.loadEnvFile(".env.local")
// Node 20 has no global WebSocket, which supabase-js's realtime client needs.
;(globalThis as { WebSocket?: unknown }).WebSocket ??= ws

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { persistSession: false } },
)

async function main() {
  const { error: patternError } = await supabase.from("patterns").upsert(
    seedPatterns.map((pattern) => ({
      name: pattern.name,
      slug: pattern.slug,
      lesson_md: pattern.lessonMarkdown,
      template_code: pattern.templateCode,
      trigger: pattern.trigger,
      time_cx: pattern.complexity.time,
      space_cx: pattern.complexity.space,
    })),
    { onConflict: "slug" },
  )
  if (patternError) throw patternError
  const { data: patternRows } = await supabase.from("patterns").select("id, slug")
  const patternIdBySlug = new Map((patternRows ?? []).map((r) => [r.slug, r.id]))
  console.log(`patterns: ${patternRows?.length}`)

  const { error: problemError } = await supabase.from("problems").upsert(
    seedProblems.map((problem) => ({
      lc_slug: problem.lcSlug,
      lc_question_id: problem.lcQuestionId ?? null,
      title: problem.title,
      difficulty: problem.difficulty,
      primary_pattern_id: patternIdBySlug.get(problem.primaryPatternSlug) ?? null,
      topic_tags: problem.topicTags,
    })),
    { onConflict: "lc_slug" },
  )
  if (problemError) throw problemError
  const { data: problemRows } = await supabase.from("problems").select("id, lc_slug")
  const problemIdBySlug = new Map((problemRows ?? []).map((r) => [r.lc_slug, r.id]))
  console.log(`problems: ${problemRows?.length}`)

  const { error: sheetError } = await supabase
    .from("sheets")
    .upsert(
      seedSheets.map((sheet) => ({ name: sheet.name, slug: sheet.slug })),
      { onConflict: "slug" },
    )
  if (sheetError) throw sheetError
  const { data: sheetRows } = await supabase.from("sheets").select("id, slug")
  const sheetIdBySlug = new Map((sheetRows ?? []).map((r) => [r.slug, r.id]))
  console.log(`sheets: ${sheetRows?.length}`)

  const membership = seedSheets.flatMap((sheet) =>
    sheet.problemSlugs
      .map((slug, position) => ({
        sheet_id: sheetIdBySlug.get(sheet.slug)!,
        problem_id: problemIdBySlug.get(slug)!,
        position,
      }))
      .filter((row) => row.sheet_id && row.problem_id),
  )
  const { error: membershipError } = await supabase
    .from("sheet_problems")
    .upsert(membership, { onConflict: "sheet_id,problem_id" })
  if (membershipError) throw membershipError
  console.log(`sheet_problems: ${membership.length}`)
  console.log("✓ seed complete")
}

main().catch((error) => {
  console.error("seed failed:", error)
  process.exit(1)
})
