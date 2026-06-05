import { PageContainer } from "@/components/page-container"
import { ErrorsBoard, type ErrorEntry } from "@/components/errors/errors-board"
import { createSupabaseServiceClient } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"

interface ErrorRow {
  id: string
  class: string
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

  const errors: ErrorEntry[] = ((data ?? []) as unknown as ErrorRow[]).map((row) => ({
    id: row.id,
    class: row.class,
    tag: row.tag,
    detail: row.detail,
    createdAt: row.created_at,
    problemSlug: row.problems?.lc_slug ?? null,
    problemTitle: row.problems?.title ?? null,
    patternName: row.problems?.patterns?.name ?? null,
  }))

  return (
    <PageContainer
      title="Errors"
      description="Every failed submission and conceptual miss, code and validation alike."
    >
      <ErrorsBoard errors={errors} />
    </PageContainer>
  )
}
