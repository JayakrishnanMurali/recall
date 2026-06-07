import { NextResponse, type NextRequest } from "next/server"
import { updateSession } from "@/lib/supabase/proxy"

/**
 * Proxy (Next.js 16's renamed Middleware). Two jobs on every matched request:
 *   1. Refresh the Supabase session cookie (keeps the user signed in).
 *   2. Gate access — EVERYTHING is behind auth. Unauthenticated page requests
 *      redirect to /login (preserving where they were headed); unauthenticated
 *      API requests get a 401. Authenticated users are bounced off /login.
 *
 * Public paths: /login and the /auth/* callback. Real authorization still lives
 * in the data layer (route handlers), per the Next.js auth guidance — this is the
 * fast optimistic gate.
 */
function isPublic(pathname: string): boolean {
  return pathname === "/login" || pathname.startsWith("/auth")
}

export async function proxy(request: NextRequest) {
  const { response, user } = await updateSession(request)
  const { pathname } = request.nextUrl

  if (!user && !isPublic(pathname)) {
    if (pathname.startsWith("/api")) {
      return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 })
    }
    const loginUrl = request.nextUrl.clone()
    loginUrl.pathname = "/login"
    loginUrl.search = ""
    if (pathname !== "/") loginUrl.searchParams.set("next", pathname)
    return copyCookies(response, NextResponse.redirect(loginUrl))
  }

  if (user && pathname === "/login") {
    const homeUrl = request.nextUrl.clone()
    homeUrl.pathname = "/"
    homeUrl.search = ""
    return copyCookies(response, NextResponse.redirect(homeUrl))
  }

  return response
}

/** Carry the refreshed auth cookies from `from` onto a redirect `to`. */
function copyCookies(from: NextResponse, to: NextResponse): NextResponse {
  from.cookies.getAll().forEach((cookie) => to.cookies.set(cookie))
  return to
}

export const config = {
  // Run on everything except Next internals, the generated favicon route, and
  // static asset files (so the login page's icon and assets load while signed out).
  matcher: [
    "/((?!_next/static|_next/image|icon|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|woff2?)$).*)",
  ],
}
