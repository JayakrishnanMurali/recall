import { NextResponse } from "next/server"
import { createSupabaseServerClient } from "@/lib/supabase/server"
import { computeReadiness } from "@/lib/readiness"
import { getServerSettings } from "@/lib/settings/server"

/**
 * GET /api/companies — the target companies (PRD v3 §07/§10), each carrying its
 * live readiness score, band, and the single weighted gap holding it down. Sorted
 * by score (most-ready first) so the list reads as a leaderboard of reachability.
 */
export async function GET() {
  const supabase = await createSupabaseServerClient()

  const [{ data: companies }, readiness, settings] = await Promise.all([
    supabase
      .from("companies")
      .select("id, slug, name, is_target, execution, loop")
      .order("name"),
    computeReadiness(supabase),
    getServerSettings(supabase),
  ])

  // Targets are per-user (settings); fall back to seeded is_target defaults.
  const targetSlugs = settings.targetCompanySlugs ?? []
  const isTarget = (slug: string, seeded: boolean) =>
    targetSlugs.length ? targetSlugs.includes(slug) : seeded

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
        isTarget: isTarget(company.slug as string, company.is_target as boolean),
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
