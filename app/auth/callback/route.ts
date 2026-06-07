import { NextResponse } from "next/server"
import { createSupabaseServerClient } from "@/lib/supabase/server"

/**
 * Magic-link landing. Supabase redirects here with a `?code=` after the user
 * clicks the email link; we exchange it for a session (cookies are set on the
 * response) and continue to `next` (or home). On failure, back to /login.
 */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get("code")
  const next = searchParams.get("next") ?? "/"

  if (code) {
    const supabase = await createSupabaseServerClient()
    const { data, error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) {
      // Optional lockdown: if ALLOWED_EMAILS is set, only those addresses may in.
      // (GitHub OAuth auto-creates users, so this keeps the app to its owner.)
      const allowed = (process.env.ALLOWED_EMAILS ?? "")
        .split(",")
        .map((e) => e.trim().toLowerCase())
        .filter(Boolean)
      const email = data.user?.email?.toLowerCase()
      if (allowed.length && (!email || !allowed.includes(email))) {
        await supabase.auth.signOut()
        return NextResponse.redirect(`${origin}/login?error=not-allowed`)
      }
      const target = next.startsWith("/") ? next : "/"
      return NextResponse.redirect(`${origin}${target}`)
    }
  }

  return NextResponse.redirect(`${origin}/login?error=link-expired`)
}
