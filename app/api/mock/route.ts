import { NextResponse } from "next/server"
import { createSupabaseServiceClient } from "@/lib/supabase/server"
import type { MockType } from "@/lib/types"

const VALID_TYPES: MockType[] = ["coding", "fe-design", "sys-design", "behavioral"]

interface MockRow {
  id: string
  type: MockType
  scheduled_at: string | null
  outcome: { score?: number; verdict?: string; perRound?: unknown[] } | null
  notes: string | null
  created_at: string
  companies: { slug: string; name: string } | null
}

/**
 * GET /api/mock — logged + scheduled mocks (PRD v3 §07), newest first, each with
 * its type, optional target company, schedule, and recorded outcome.
 */
export async function GET() {
  const supabase = createSupabaseServiceClient()
  const { data: mocks } = await supabase
    .from("mocks")
    .select("id, type, scheduled_at, outcome, notes, created_at, companies(slug, name)")
    .order("scheduled_at", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false })

  const rows = ((mocks ?? []) as unknown as MockRow[]).map((mock) => ({
    id: mock.id,
    type: mock.type,
    scheduledAt: mock.scheduled_at,
    outcome: mock.outcome ?? null,
    notes: mock.notes ?? null,
    companySlug: mock.companies?.slug ?? null,
    companyName: mock.companies?.name ?? null,
    createdAt: mock.created_at,
  }))

  return NextResponse.json({ mocks: rows })
}

/**
 * POST /api/mock — schedule a mock or log its outcome (PRD v3 §07). Body:
 * { type, companySlug?, scheduledAt?, outcome?, notes? }.
 */
export async function POST(request: Request) {
  let body: {
    type?: MockType
    companySlug?: string | null
    scheduledAt?: string | null
    outcome?: Record<string, unknown> | null
    notes?: string | null
  }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: "BAD_REQUEST" }, { status: 400 })
  }
  if (!body.type || !VALID_TYPES.includes(body.type)) {
    return NextResponse.json({ error: "BAD_REQUEST" }, { status: 400 })
  }

  const supabase = createSupabaseServiceClient()

  let companyId: string | null = null
  if (body.companySlug) {
    const { data: company } = await supabase
      .from("companies")
      .select("id")
      .eq("slug", body.companySlug)
      .maybeSingle()
    companyId = (company?.id as string | undefined) ?? null
  }

  const { data: inserted, error } = await supabase
    .from("mocks")
    .insert({
      type: body.type,
      company_id: companyId,
      scheduled_at: body.scheduledAt ?? null,
      outcome: body.outcome ?? {},
      notes: body.notes ?? null,
    })
    .select("id")
    .maybeSingle()
  if (error) {
    console.error("mock insert failed", error)
    return NextResponse.json({ error: "INSERT_FAILED" }, { status: 500 })
  }

  return NextResponse.json({ id: inserted?.id ?? null })
}
