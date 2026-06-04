import { createBrowserClient } from "@supabase/ssr"

/**
 * Browser Supabase client (anon key). Used only for non-privileged reads from
 * Client Components. All LeetCode-touching and write paths go through the
 * server (route handlers / Server Actions) so the session cookie never leaks.
 */
export function createSupabaseBrowserClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  )
}
