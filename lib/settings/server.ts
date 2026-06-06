import "server-only"
import { createSupabaseServiceClient } from "@/lib/supabase/server"
import { mergeSettings, type RecallSettings } from "@/lib/settings/schema"

type ServiceClient = ReturnType<typeof createSupabaseServiceClient>

/**
 * Reads the singleton user settings from the `settings` row (jsonb `data`),
 * merged onto the defaults. This is the server-side source of truth for the
 * preferences that drive server behaviour — `perTrackConfig` (session composer +
 * plan) and `targetRetention` (FSRS scheduling). Returns defaults if the row is
 * missing. Pass an existing service client to share a request's connection.
 */
export async function getServerSettings(client?: ServiceClient): Promise<RecallSettings> {
  const supabase = client ?? createSupabaseServiceClient()
  const { data } = await supabase
    .from("settings")
    .select("data")
    .eq("id", true)
    .maybeSingle()
  return mergeSettings(data?.data)
}
