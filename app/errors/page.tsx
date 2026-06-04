import Link from "next/link"
import { PageContainer } from "@/components/page-container"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { seedErrors } from "@/lib/seed/dashboard"
import { getProblemBySlug } from "@/lib/seed/sheets"
import { getPatternBySlug } from "@/lib/seed/patterns"
import type { ErrorClass } from "@/lib/types"
import { cn } from "@/lib/utils"

const classStyle: Record<ErrorClass, string> = {
  WA: "border-destructive/40 text-destructive",
  TLE: "border-warning/40 text-warning",
  RE: "border-warning/40 text-warning",
  CE: "border-warning/40 text-warning",
  concept: "border-info/40 text-info",
  "complexity-miss": "border-info/40 text-info",
}

export default function ErrorsPage() {
  return (
    <PageContainer
      title="Errors"
      description="Every failed submission and conceptual miss — code errors and validation misses alike."
    >
      <Card className="overflow-hidden py-0">
        <div className="divide-y divide-border">
          {seedErrors.map((error, index) => {
            const problem = getProblemBySlug(error.problemSlug)
            const pattern = getPatternBySlug(error.patternSlug)
            return (
              <div key={index} className="flex items-start gap-4 px-4 py-3.5">
                <Badge
                  variant="outline"
                  className={cn(
                    "mt-0.5 w-32 shrink-0 justify-center font-mono text-[10px] tracking-wide",
                    classStyle[error.errorClass],
                  )}
                >
                  {error.errorClass}
                </Badge>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    {problem ? (
                      <Link
                        href={`/solve/${problem.lcSlug}`}
                        className="truncate text-sm hover:text-primary"
                      >
                        {problem.title}
                      </Link>
                    ) : (
                      <span className="truncate text-sm">{error.problemSlug}</span>
                    )}
                    {pattern ? (
                      <span className="shrink-0 text-xs text-muted-foreground">
                        · {pattern.name}
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-0.5 text-sm text-muted-foreground">{error.detail}</p>
                </div>
              </div>
            )
          })}
        </div>
      </Card>
    </PageContainer>
  )
}
