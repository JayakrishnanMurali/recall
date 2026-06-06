"use client"

import { useQuery } from "@tanstack/react-query"
import { PageContainer } from "@/components/page-container"
import { apiFetch } from "@/lib/api"
import { ErrorsBoard, type ErrorEntry } from "@/components/errors/errors-board"

/**
 * /errors — the cross-track Error Engine log (PRD v3 §12): code misses (WA/TLE/
 * RE/CE) and conceptual misses (concept/complexity-miss/design-gap/story-gap)
 * across every track.
 */
export default function ErrorsPage() {
  const { data } = useQuery({
    queryKey: ["errors"],
    queryFn: () => apiFetch<{ errors: ErrorEntry[] }>("/api/errors"),
  })

  return (
    <PageContainer
      title="Errors"
      description="Every miss across every track — code and conceptual — so recurring mistakes surface instead of hiding."
    >
      <ErrorsBoard errors={data?.errors ?? []} />
    </PageContainer>
  )
}
