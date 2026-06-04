import Link from "next/link"
import { PageContainer } from "@/components/page-container"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { createSupabaseServiceClient } from "@/lib/supabase/server"
import type { ErrorClass } from "@/lib/types"
import { cn } from "@/lib/utils"

export const dynamic = "force-dynamic"

const classStyle: Record<string, string> = {
  WA: "border-destructive/40 text-destructive",
  TLE: "border-warning/40 text-warning",
  RE: "border-warning/40 text-warning",
  CE: "border-warning/40 text-warning",
  concept: "border-info/40 text-info",
  "complexity-miss": "border-info/40 text-info",
}

interface ErrorRow {
  id: string
  class: ErrorClass
  tag: string | null
  detail: string | null
  created_at: string
  problems: { lc_slug: string; title: string; patterns: { name: string } | null } | null
}

export default async function ErrorsPage() {
  const supabase = createSupabaseServiceClient()
  const { data } = await supabase
    .from("errors")
    .select("id, class, tag, detail, created_at, problems(lc_slug, title, patterns(name))")
    .order("created_at", { ascending: false })
    .limit(200)
  const errors = (data ?? []) as unknown as ErrorRow[]

  const counts = errors.reduce<Record<string, number>>((acc, row) => {
    acc[row.class] = (acc[row.class] ?? 0) + 1
    return acc
  }, {})
  const summary = Object.entries(counts).sort((a, b) => b[1] - a[1])

  return (
    <PageContainer
      title="Errors"
      description="Every failed submission and conceptual miss — code errors and validation misses alike."
    >
      {summary.length > 0 ? (
        <div className="mb-6 flex flex-wrap gap-2">
          {summary.map(([cls, count]) => (
            <Badge
              key={cls}
              variant="outline"
              className={cn("gap-1.5 font-mono text-[11px]", classStyle[cls])}
            >
              {cls}
              <span className="text-foreground">{count}</span>
            </Badge>
          ))}
        </div>
      ) : null}

      <Card className="overflow-hidden py-0">
        {errors.length === 0 ? (
          <div className="px-4 py-10 text-center text-sm text-muted-foreground">
            No errors logged yet — they appear as you submit, skip, and validate.
          </div>
        ) : (
          <div className="divide-y divide-border">
            {errors.map((row) => (
              <div key={row.id} className="flex items-start gap-4 px-4 py-3.5">
                <Badge
                  variant="outline"
                  className={cn(
                    "mt-0.5 w-32 shrink-0 justify-center font-mono text-[10px] tracking-wide",
                    classStyle[row.class],
                  )}
                >
                  {row.class}
                </Badge>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    {row.problems ? (
                      <Link
                        href={`/solve/${row.problems.lc_slug}`}
                        className="truncate text-sm hover:text-primary"
                      >
                        {row.problems.title}
                      </Link>
                    ) : (
                      <span className="truncate text-sm text-muted-foreground">general</span>
                    )}
                    {row.problems?.patterns ? (
                      <span className="shrink-0 text-xs text-muted-foreground">
                        · {row.problems.patterns.name}
                      </span>
                    ) : null}
                    {row.tag ? (
                      <span className="shrink-0 font-mono text-[10px] text-muted-foreground">
                        [{row.tag}]
                      </span>
                    ) : null}
                  </div>
                  {row.detail ? (
                    <p className="mt-0.5 text-sm text-muted-foreground">{row.detail}</p>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </PageContainer>
  )
}
