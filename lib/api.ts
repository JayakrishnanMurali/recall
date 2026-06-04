/** Raised when a server route reports the LeetCode cookie is no longer valid. */
export class SessionExpiredError extends Error {
  constructor() {
    super("SESSION_EXPIRED")
    this.name = "SessionExpiredError"
  }
}

/**
 * Thin fetch wrapper for our own API routes. Translates a 401 SESSION_EXPIRED
 * body into {@link SessionExpiredError} so the QueryCache can trigger the
 * cookie re-auth dialog (PRD §09, flow E).
 */
export async function apiFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init)
  if (response.status === 401) {
    const body = await response.json().catch(() => null)
    if (body?.error === "SESSION_EXPIRED") throw new SessionExpiredError()
  }
  if (!response.ok) {
    throw new Error(`Request failed: ${response.status}`)
  }
  return response.json() as Promise<T>
}
