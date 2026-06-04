import Link from "next/link"
import { PageContainer } from "@/components/page-container"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { createSupabaseServiceClient } from "@/lib/supabase/server"
import type { Difficulty } from "@/lib/types"
import { Check } from "lucide-react"

export const dynamic = "force-dynamic"

const difficultyColor: Record<string, string> = {
  Easy: "text-primary",
  Medium: "text-warning",
  Hard: "text-destructive",
}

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

  const neetcode = memberRows
    .filter((m) => m.problems && (sheets ?? []).find((s) => s.id === m.sheet_id)?.slug === "neetcode-150")
    .map((m) => m.problems!)

  return (
    <PageContainer
      title="Sheets"
      description="Your active problem sets. The active sheet feeds the New queue."
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {(sheets ?? []).map((sheet) => {
          const inSheet = memberRows.filter((m) => m.sheet_id === sheet.id)
          const total = inSheet.length
          const solvedCount = inSheet.filter((m) => solved.has(m.problem_id)).length
          const pct = total > 0 ? Math.round((solvedCount / total) * 100) : 0
          return (
            <Card key={sheet.id} className="flex flex-col">
              <CardHeader>
                <CardTitle className="text-base">{sheet.name}</CardTitle>
                <p className="font-mono text-xs text-muted-foreground">
                  {solvedCount} / {total} solved
                </p>
              </CardHeader>
              <CardContent className="mt-auto space-y-3">
                <Progress value={pct} />
                <span className="font-mono text-xs text-muted-foreground">{pct}%</span>
              </CardContent>
            </Card>
          )
        })}
      </div>

      <h2 className="mt-10 mb-3 text-sm font-semibold text-muted-foreground">
        Catalog · NeetCode 150
      </h2>
      <Card className="overflow-hidden py-0">
        <div className="divide-y divide-border">
          {neetcode.map((problem) => (
            <Link
              key={problem.lc_slug}
              href={`/solve/${problem.lc_slug}`}
              className="flex items-center gap-4 px-4 py-2.5 transition-colors hover:bg-accent/50"
            >
              <span className="w-10 font-mono text-[11px] text-muted-foreground">
                {problem.lc_question_id}
              </span>
              {solved.has((memberRows.find((m) => m.problems?.lc_slug === problem.lc_slug)?.problem_id) ?? "") ? (
                <Check className="size-3.5 text-primary" aria-label="solved" />
              ) : (
                <span className="size-3.5" />
              )}
              <span className="flex-1 truncate text-sm">{problem.title}</span>
              <Badge variant="outline" className="hidden font-normal text-muted-foreground sm:inline-flex">
                {problem.topic_tags?.[0]}
              </Badge>
              <span className={`w-16 text-right font-mono text-xs ${difficultyColor[problem.difficulty]}`}>
                {problem.difficulty}
              </span>
            </Link>
          ))}
        </div>
      </Card>
    </PageContainer>
  )
}
