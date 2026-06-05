import { PageContainer } from "@/components/page-container"
import { PracticeTabs } from "@/components/practice/practice-tabs"
import { createSupabaseServiceClient } from "@/lib/supabase/server"
import type { Difficulty } from "@/lib/types"

export const dynamic = "force-dynamic"

export default async function PracticePage() {
  const supabase = createSupabaseServiceClient()
  const [{ data: patternData }, { data: problemData }] = await Promise.all([
    supabase.from("patterns").select("slug, name, template_code, trigger").order("name"),
    supabase.from("problems").select("lc_slug, title, difficulty"),
  ])

  const patterns = (patternData ?? []).map((p) => ({
    slug: p.slug,
    name: p.name,
    templateCode: p.template_code,
    trigger: p.trigger,
  }))
  const problems = (problemData ?? []).map((p) => ({
    slug: p.lc_slug,
    title: p.title,
    difficulty: p.difficulty as Difficulty,
  }))

  return (
    <PageContainer
      title="Practice"
      description="Pressure-test recall: write a pattern's skeleton blind, or solve under a live countdown."
    >
      <PracticeTabs patterns={patterns} problems={problems} />
    </PageContainer>
  )
}
