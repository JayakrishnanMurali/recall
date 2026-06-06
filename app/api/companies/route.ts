import { NextResponse } from "next/server"
import { createSupabaseServiceClient } from "@/lib/supabase/server"
import { computeReadiness } from "@/lib/readiness"

/**
 * GET /api/companies — the target companies (PRD v3 §07/§10), each carrying its
 * live readiness score, band, and the single weighted gap holding it down. Sorted
 * by score (most-ready first) so the list reads as a leaderboard of reachability.
 */
export async function GET() {
  const supabase = createSupabaseServiceClient()

  const [{ data: companies }, readiness] = await Promise.all([
    supabase
      .from("companies")
      .select("id, slug, name, is_target, execution, loop")
      .order("name"),
    computeReadiness(supabase),
  ])

  const readinessBySlug = new Map(
    readiness.perCompany.map((company) => [company.companySlug, company]),
  )

  const rows = (companies ?? [])
    .map((company) => {
      const score = readinessBySlug.get(company.slug)
      const loop = (company.loop ?? []) as { name: string; type: string }[]
      return {
        slug: company.slug as string,
        name: company.name as string,
        isTarget: company.is_target as boolean,
        execution: company.execution as boolean,
        roundCount: loop.length,
        score: score?.score ?? 0,
        band: score?.band ?? "out-of-reach",
        blocker: score?.blocker ?? null,
      }
    })
    .sort((a, b) => {
      // Targets first, then by readiness score descending.
      if (a.isTarget !== b.isTarget) return a.isTarget ? -1 : 1
      return b.score - a.score
    })

  return NextResponse.json({ companies: rows })
}
