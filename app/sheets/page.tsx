import Link from "next/link"
import { PageContainer } from "@/components/page-container"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { seedSheets, seedProblems } from "@/lib/seed/sheets"
import type { Difficulty } from "@/lib/types"

const difficultyColor: Record<Difficulty, string> = {
  Easy: "text-primary",
  Medium: "text-warning",
  Hard: "text-destructive",
}

export default function SheetsPage() {
  return (
    <PageContainer
      title="Sheets"
      description="Your active problem sets. The active sheet feeds the New queue."
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {seedSheets.map((sheet) => {
          const total = sheet.problemSlugs.length
          const pct = Math.round((sheet.solvedCount / total) * 100)
          return (
            <Card key={sheet.id} className="flex flex-col">
              <CardHeader>
                <CardTitle className="text-base">{sheet.name}</CardTitle>
                <p className="font-mono text-xs text-muted-foreground">
                  {sheet.solvedCount} / {total} solved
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
          {seedProblems.map((problem) => (
            <Link
              key={problem.id}
              href={`/solve/${problem.lcSlug}`}
              className="flex items-center gap-4 px-4 py-2.5 transition-colors hover:bg-accent/50"
            >
              <span className="w-10 font-mono text-[11px] text-muted-foreground">
                {problem.lcQuestionId}
              </span>
              <span className="flex-1 truncate text-sm">{problem.title}</span>
              <Badge variant="outline" className="hidden font-normal text-muted-foreground sm:inline-flex">
                {problem.topicTags[0]}
              </Badge>
              <span
                className={`w-16 text-right font-mono text-xs ${difficultyColor[problem.difficulty]}`}
              >
                {problem.difficulty}
              </span>
            </Link>
          ))}
        </div>
      </Card>
    </PageContainer>
  )
}
