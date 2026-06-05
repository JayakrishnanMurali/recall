import { PageContainer } from "@/components/page-container"
import { MockController } from "@/components/mock/mock-controller"
import { createSupabaseServiceClient } from "@/lib/supabase/server"
import type { Difficulty } from "@/lib/types"

export const dynamic = "force-dynamic"

export default async function MockPage() {
  const supabase = createSupabaseServiceClient()
  const { data } = await supabase.from("problems").select("lc_slug, title, difficulty")
  const problems = (data ?? []).map((p) => ({
    slug: p.lc_slug,
    title: p.title,
    difficulty: p.difficulty as Difficulty,
  }))

  return (
    <PageContainer
      title="Mock interview"
      description="Solve under a live countdown, full screen, like the real thing."
    >
      <MockController allProblems={problems} />
    </PageContainer>
  )
}
