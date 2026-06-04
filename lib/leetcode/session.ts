import "server-only"
import { createSupabaseServiceClient } from "@/lib/supabase/server"
import { decryptSecret, encryptSecret } from "./crypto"

export interface LeetCodeSession {
  session: string
  csrf: string
  validatedAt: string | null
}

/**
 * Resolves the active LeetCode credentials (PRD §09). Prefers the encrypted
 * row in Supabase (written by the cookie modal); falls back to the env
 * bootstrap (LEETCODE_SESSION / LEETCODE_CSRF) on a cold project.
 */
export async function getActiveSession(): Promise<LeetCodeSession | null> {
  const supabase = createSupabaseServiceClient()
  const { data } = await supabase
    .from("lc_session")
    .select("enc_session, enc_csrf, validated_at")
    .eq("id", true)
    .maybeSingle()

  if (data?.enc_session && data.enc_csrf) {
    try {
      return {
        session: decryptSecret(data.enc_session),
        csrf: decryptSecret(data.enc_csrf),
        validatedAt: data.validated_at,
      }
    } catch {
      // Key rotated or corrupt row — fall through to env bootstrap.
    }
  }

  const envSession = process.env.LEETCODE_SESSION
  const envCsrf = process.env.LEETCODE_CSRF
  if (envSession && envCsrf) {
    return { session: envSession, csrf: envCsrf, validatedAt: null }
  }
  return null
}

/** Encrypts and persists credentials, stamping validated_at = now (PRD §09). */
export async function saveSession(session: string, csrf: string): Promise<void> {
  const supabase = createSupabaseServiceClient()
  const { error } = await supabase.from("lc_session").upsert(
    {
      id: true,
      enc_session: encryptSecret(session),
      enc_csrf: encryptSecret(csrf),
      validated_at: new Date().toISOString(),
    },
    { onConflict: "id" },
  )
  if (error) throw error
}
