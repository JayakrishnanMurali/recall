import { PageContainer } from "@/components/page-container"
import { DrillBoard } from "@/components/drill/drill-board"
import { createSupabaseServiceClient } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"

export default async function DrillPage() {
  const supabase = createSupabaseServiceClient()
  const { data } = await supabase
    .from("patterns")
    .select("slug, name, template_code, trigger")
    .order("name")
  const patterns = (data ?? []).map((p) => ({
    slug: p.slug,
    name: p.name,
    templateCode: p.template_code,
    trigger: p.trigger,
  }))

  return (
    <PageContainer
      title="Blind-template drill"
      description="Type a pattern's skeleton from scratch. Recognising it isn't the same as writing it. Graded with the clipboard loop."
    >
      {patterns.length > 0 ? (
        <DrillBoard patterns={patterns} />
      ) : (
        <p className="text-sm text-muted-foreground">No patterns yet.</p>
      )}
    </PageContainer>
  )
}
