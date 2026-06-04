import { NextResponse } from "next/server"
import { validateActiveSession, validateCredentials } from "@/lib/leetcode/client"
import { saveSession } from "@/lib/leetcode/session"

/** GET /api/lc/auth — current LeetCode session validity (PRD §09). */
export async function GET() {
  const result = await validateActiveSession()
  return NextResponse.json(result)
}

/**
 * POST /api/lc/auth — re-authenticate with a freshly pasted cookie. Validates
 * live before persisting the encrypted copy. The csrf may be supplied directly
 * or parsed out of a full cookie string.
 */
export async function POST(request: Request) {
  let body: { session?: string; csrf?: string }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ valid: false, error: "BAD_REQUEST" }, { status: 400 })
  }

  const raw = body.session?.trim()
  // Users often paste the entire cookie blob — pull just the values we need.
  const session = extractSession(raw)
  const csrf = (body.csrf?.trim() || extractCsrf(raw)) ?? ""
  if (!session || !csrf) {
    return NextResponse.json(
      { valid: false, error: "MISSING_FIELDS" },
      { status: 400 },
    )
  }

  const result = await validateCredentials(session, csrf)
  if (!result.valid) {
    return NextResponse.json({ valid: false, error: "INVALID" }, { status: 401 })
  }

  try {
    await saveSession(session, csrf)
  } catch (error) {
    console.error("saveSession failed", error)
    return NextResponse.json({ valid: false, error: "SAVE_FAILED" }, { status: 500 })
  }
  return NextResponse.json(result)
}

/** Pull the LEETCODE_SESSION value out of a pasted cookie blob, else use as-is. */
function extractSession(maybeCookie?: string): string {
  if (!maybeCookie) return ""
  return maybeCookie.match(/LEETCODE_SESSION=([^;\s]+)/)?.[1] ?? maybeCookie
}

/** Pull csrftoken= out of a pasted cookie blob, if the user pasted the whole thing. */
function extractCsrf(maybeCookie?: string): string | undefined {
  if (!maybeCookie) return undefined
  return maybeCookie.match(/csrftoken=([^;\s]+)/)?.[1]
}
