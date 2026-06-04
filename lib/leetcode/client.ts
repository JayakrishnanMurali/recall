import "server-only"
import { Credential, LeetCode } from "leetcode-query"
import { getActiveSession } from "./session"

/** Thrown when no/invalid LeetCode session — surfaces as 401 SESSION_EXPIRED. */
export class SessionExpiredError extends Error {
  constructor() {
    super("SESSION_EXPIRED")
    this.name = "SessionExpiredError"
  }
}

/**
 * Builds an authenticated leetcode-query client from the stored credentials.
 * leetcode-query has a built-in rate limiter; we keep one client per request.
 * Throws {@link SessionExpiredError} when there is no usable session.
 */
export async function getLeetCodeClient(): Promise<{
  client: LeetCode
  csrf: string
  session: string
}> {
  const active = await getActiveSession()
  if (!active) throw new SessionExpiredError()
  const credential = new Credential({ session: active.session, csrf: active.csrf })
  return { client: new LeetCode(credential), csrf: active.csrf, session: active.session }
}

/**
 * Live validity check (PRD §09): a username coming back from `whoami` with
 * `isSignedIn` means the cookie is live.
 */
export async function validateActiveSession(): Promise<{
  valid: boolean
  username?: string
}> {
  const active = await getActiveSession()
  if (!active) return { valid: false }
  try {
    const credential = new Credential({ session: active.session, csrf: active.csrf })
    const leetcode = new LeetCode(credential)
    const whoami = await leetcode.whoami()
    if (whoami.isSignedIn && whoami.username) {
      return { valid: true, username: whoami.username }
    }
    return { valid: false }
  } catch {
    return { valid: false }
  }
}

/** Validates an explicitly supplied cookie pair (used by the cookie modal). */
export async function validateCredentials(
  session: string,
  csrf: string,
): Promise<{ valid: boolean; username?: string }> {
  try {
    const credential = new Credential({ session, csrf })
    const leetcode = new LeetCode(credential)
    const whoami = await leetcode.whoami()
    if (whoami.isSignedIn && whoami.username) {
      return { valid: true, username: whoami.username }
    }
    return { valid: false }
  } catch {
    return { valid: false }
  }
}
