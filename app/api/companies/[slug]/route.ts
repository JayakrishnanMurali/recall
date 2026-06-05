import { NextResponse } from "next/server"
import { createSupabaseServiceClient } from "@/lib/supabase/server"

/**
 * GET /api/companies/[slug] — a company's catalog problems, ranked by ask
 * frequency, with difficulty, pattern, recency, and solved status. Powers the
 * Companies practice tab (a free-time surface, independent of the daily sheet).
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params
  const supabase = createSupabaseServiceClient()

  const { data: company } = await supabase
    .from("companies")
    .select("id, name")
    .eq("slug", slug)
    .maybeSingle()
  if (!company) {
    return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 })
  }

  const { data: links } = await supabase
    .from("problem_companies")
    .select("problem_id, frequency, recency")
    .eq("company_id", company.id)

  const linkRows = links ?? []
  const problemIds = linkRows.map((l) => l.problem_id as string)
  if (problemIds.length === 0) {
    return NextResponse.json({ name: company.name, problems: [] })
  }

  const [{ data: problems }, { data: accepted }] = await Promise.all([
    supabase
      .from("problems")
      .select("id, lc_slug, lc_question_id, title, difficulty, patterns(name)")
      .in("id", problemIds),
    supabase.from("attempts").select("problem_id").eq("verdict", "Accepted").in("problem_id", problemIds),
  ])

  const problemById = new Map((problems ?? []).map((p) => [p.id, p]))
  const solved = new Set((accepted ?? []).map((a) => a.problem_id))

  const rows = linkRows
    .map((link) => {
      const problem = problemById.get(link.problem_id as string)
      if (!problem) return null
      const pattern = problem.patterns as unknown as { name: string } | null
      return {
        slug: problem.lc_slug,
        qid: problem.lc_question_id,
        title: problem.title,
        difficulty: problem.difficulty,
        patternName: pattern?.name ?? null,
        frequency: link.frequency as number,
        recency: link.recency as string,
        solved: solved.has(link.problem_id as string),
      }
    })
    .filter((row): row is NonNullable<typeof row> => row !== null)
    .sort((a, b) => b.frequency - a.frequency)

  return NextResponse.json({ name: company.name, problems: rows })
}
