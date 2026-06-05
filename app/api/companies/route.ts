import { NextResponse } from "next/server"
import { createSupabaseServiceClient } from "@/lib/supabase/server"

/**
 * GET /api/companies — the company targets for the daily session, each with how
 * many catalog problems carry a signal for that company. Powers the company
 * focus picker on Today.
 */
export async function GET() {
  const supabase = createSupabaseServiceClient()
  const [{ data: companies }, { data: links }] = await Promise.all([
    supabase.from("companies").select("id, name, slug").order("name"),
    supabase.from("problem_companies").select("company_id"),
  ])

  const countByCompany = (links ?? []).reduce<Record<string, number>>((acc, link) => {
    acc[link.company_id] = (acc[link.company_id] ?? 0) + 1
    return acc
  }, {})

  return NextResponse.json({
    companies: (companies ?? []).map((company) => ({
      name: company.name,
      slug: company.slug,
      problemCount: countByCompany[company.id] ?? 0,
    })),
  })
}
