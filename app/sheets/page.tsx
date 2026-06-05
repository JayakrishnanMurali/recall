import { PageContainer } from "@/components/page-container"
import { BrowseTabs } from "@/components/sheets/browse-tabs"
import { type SheetView } from "@/components/sheets/sheets-board"
import { createSupabaseServiceClient } from "@/lib/supabase/server"
import type { Difficulty } from "@/lib/types"

export const dynamic = "force-dynamic"

interface MemberRow {
  sheet_id: string
  problem_id: string
  position: number
  problems: {
    lc_slug: string
    lc_question_id: string | null
    title: string
    difficulty: Difficulty
    topic_tags: string[]
  } | null
}

export default async function SheetsPage() {
  const supabase = createSupabaseServiceClient()
  const [{ data: sheets }, { data: members }, { data: accepted }] = await Promise.all([
    supabase.from("sheets").select("id, name, slug"),
    supabase
      .from("sheet_problems")
      .select(
        "sheet_id, problem_id, position, problems(lc_slug, lc_question_id, title, difficulty, topic_tags)",
      )
      .order("position"),
    supabase.from("attempts").select("problem_id").eq("verdict", "Accepted"),
  ])

  const solved = new Set((accepted ?? []).map((a) => a.problem_id))
  const memberRows = (members ?? []) as unknown as MemberRow[]

  const sheetViews: SheetView[] = (sheets ?? []).map((sheet) => {
    const rows = memberRows.filter((m) => m.sheet_id === sheet.id && m.problems)
    const problems = rows.map((m) => ({
      slug: m.problems!.lc_slug,
      qid: m.problems!.lc_question_id,
      title: m.problems!.title,
      difficulty: m.problems!.difficulty,
      tag: m.problems!.topic_tags?.[0] ?? null,
      solved: solved.has(m.problem_id),
    }))
    return {
      slug: sheet.slug,
      name: sheet.name,
      problems,
      solvedCount: problems.filter((p) => p.solved).length,
    }
  })

  return (
    <PageContainer
      title="Browse"
      description="Your sheets feed the daily session; companies are a free-time practice set. Pick anything to solve."
    >
      <BrowseTabs sheets={sheetViews} />
    </PageContainer>
  )
}
