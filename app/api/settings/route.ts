import { NextResponse } from "next/server"
import { createSupabaseServerClient } from "@/lib/supabase/server"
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
  const supabase = await createSupabaseServerClient()
  // RLS scopes this to the signed-in user's single settings row.
  const { data } = await supabase.from("settings").select("data").maybeSingle()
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

  const supabase = await createSupabaseServerClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 })

  const current = await getServerSettings(supabase)
  const next = mergeSettings({ ...current, ...(patch as object) })

  const { error } = await supabase
    .from("settings")
    .upsert({ user_id: user.id, data: next }, { onConflict: "user_id" })
  if (error) {
    console.error("settings upsert failed", error)
    return NextResponse.json({ error: "UPDATE_FAILED" }, { status: 500 })
  }

  // Targets are PER-USER and live in settings.targetCompanySlugs — readiness and
  // the composer read them from here. (We no longer mirror onto the global
  // companies.is_target flag: it's a shared catalog row, and RLS makes it
  // read-only to users.)
  return NextResponse.json({ settings: next })
}
