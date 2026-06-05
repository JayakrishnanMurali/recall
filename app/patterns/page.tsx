import { PageContainer } from "@/components/page-container"
import { PatternsBoard, type PatternCard } from "@/components/patterns/patterns-board"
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

  const patterns: PatternCard[] = snapshot.patterns.map((pattern) => ({
    slug: pattern.slug,
    name: pattern.name,
    trigger: triggerBySlug.get(pattern.slug) ?? "",
    mastery: pattern.mastery,
    solved: pattern.solved,
    ready: pattern.ready,
  }))

  return (
    <PageContainer
      title="Patterns"
      description="The core unit of Recall. Master the patterns, not the problems. Mastery is live."
    >
      <PatternsBoard patterns={patterns} />
    </PageContainer>
  )
}
