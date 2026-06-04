import Link from "next/link"
import { PageContainer } from "@/components/page-container"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { MasteryBar } from "@/components/mastery-bar"
import { createSupabaseServiceClient } from "@/lib/supabase/server"
import { computeMastery } from "@/lib/stats/mastery"

export const dynamic = "force-dynamic"

export default async function PatternsPage() {
  const supabase = createSupabaseServiceClient()
  const [snapshot, { data: patternRows }] = await Promise.all([
    computeMastery(supabase),
    supabase.from("patterns").select("slug, trigger"),
  ])
  const triggerBySlug = new Map((patternRows ?? []).map((p) => [p.slug, p.trigger]))

  return (
    <PageContainer
      title="Patterns"
      description="The core unit of Recall. Master ~25 patterns, not 150 problems. Mastery is live."
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {snapshot.patterns.map((pattern) => (
          <Link key={pattern.slug} href={`/patterns/${pattern.slug}`}>
            <Card className="h-full transition-colors hover:border-border-strong">
              <CardHeader>
                <CardTitle className="flex items-center justify-between gap-2 text-base">
                  <span className="truncate">{pattern.name}</span>
                  {pattern.ready ? (
                    <span className="shrink-0 rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-medium text-primary">
                      ready
                    </span>
                  ) : null}
                </CardTitle>
                <p className="line-clamp-2 text-xs text-muted-foreground">
                  {triggerBySlug.get(pattern.slug)}
                </p>
              </CardHeader>
              <CardContent>
                <MasteryBar mastery={pattern.mastery} />
                <div className="mt-2 flex items-center justify-between font-mono text-[11px] text-muted-foreground">
                  <span>mastery {pattern.mastery}</span>
                  <span>{pattern.solved} solved</span>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </PageContainer>
  )
}
