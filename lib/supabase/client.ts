import { createBrowserClient } from "@supabase/ssr"

/**
 * Browser Supabase client (anon key). Used for non-privileged reads and the
 * passkey ceremonies (registration / sign-in run in the browser via WebAuthn).
 * `experimental.passkey` opts into Supabase's experimental passkey API; the
 * session it creates is persisted to cookies (createBrowserClient) so the proxy
 * and server see it. All write paths still go through the server.
 */
export function createSupabaseBrowserClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { experimental: { passkey: true } } },
  )
}
