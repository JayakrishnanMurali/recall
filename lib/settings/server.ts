import "server-only"
import { createSupabaseServerClient } from "@/lib/supabase/server"
import { mergeSettings, type RecallSettings } from "@/lib/settings/schema"

type ServiceClient = Awaited<ReturnType<typeof createSupabaseServerClient>>

/**
 * Reads the singleton user settings from the `settings` row (jsonb `data`),
 * merged onto the defaults. This is the server-side source of truth for the
 * preferences that drive server behaviour — `perTrackConfig` (session composer +
 * plan) and `targetRetention` (FSRS scheduling). Returns defaults if the row is
 * missing. Pass an existing service client to share a request's connection.
 */
export async function getServerSettings(client?: ServiceClient): Promise<RecallSettings> {
  const supabase = client ?? await createSupabaseServerClient()
  // RLS scopes this to the signed-in user's single settings row.
  const { data } = await supabase.from("settings").select("data").maybeSingle()
  return mergeSettings(data?.data)
}
