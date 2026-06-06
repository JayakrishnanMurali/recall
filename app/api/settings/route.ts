import { NextResponse } from "next/server"
import { createSupabaseServiceClient } from "@/lib/supabase/server"
import { getServerSettings } from "@/lib/settings/server"
import { mergeSettings } from "@/lib/settings/schema"

/**
 * GET /api/settings — the user's settings from the singleton `settings` row,
 * merged onto the defaults, plus an `exists` flag. The client uses `exists` to
 * decide whether to overwrite its locally-cached settings on boot: when no row
 * exists yet, the returned `settings` are just defaults, so the client keeps its
 * local copy and seeds the row instead (PRD v3 §11).
 */
export async function GET() {
  const supabase = createSupabaseServiceClient()
  const { data } = await supabase
    .from("settings")
    .select("data")
    .eq("id", true)
    .maybeSingle()
  return NextResponse.json({ settings: mergeSettings(data?.data), exists: Boolean(data) })
}

/**
 * PUT /api/settings — persist a (partial) settings patch. The body is shallow-
 * merged onto whatever is already stored, then validated against the known keys
 * before upserting the singleton row. The client PUTs the full snapshot on every
 * change (debounced), so a partial body simply means "leave the rest untouched".
 */
export async function PUT(request: Request) {
  let patch: unknown
  try {
    patch = await request.json()
  } catch {
    return NextResponse.json({ error: "BAD_REQUEST" }, { status: 400 })
  }

  const supabase = createSupabaseServiceClient()
  const current = await getServerSettings(supabase)
  const next = mergeSettings({ ...current, ...(patch as object) })

  const { error } = await supabase
    .from("settings")
    .upsert({ id: true, data: next }, { onConflict: "id" })
  if (error) {
    console.error("settings upsert failed", error)
    return NextResponse.json({ error: "UPDATE_FAILED" }, { status: 500 })
  }

  // Mirror the chosen targets onto companies.is_target so the readiness/company
  // views reflect a target change immediately — without waiting for a full plan
  // regeneration (which is only needed to re-weight the plan's phases).
  const targetsChanged =
    JSON.stringify([...current.targetCompanySlugs].sort()) !==
    JSON.stringify([...next.targetCompanySlugs].sort())
  if (targetsChanged) {
    await supabase.from("companies").update({ is_target: false }).neq("slug", "__none__")
    if (next.targetCompanySlugs.length) {
      await supabase
        .from("companies")
        .update({ is_target: true })
        .in("slug", next.targetCompanySlugs)
    }
  }

  return NextResponse.json({ settings: next })
}
