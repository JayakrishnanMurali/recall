/**
 * Runs once at server startup (Next.js instrumentation). Node 20 has no global
 * `WebSocket`, which @supabase/supabase-js needs when it constructs its realtime
 * client — without this, any Supabase client created on the server throws. We
 * never use realtime, but the polyfill keeps the constructor happy.
 */
export async function register() {
  if (
    process.env.NEXT_RUNTIME === "nodejs" &&
    typeof (globalThis as { WebSocket?: unknown }).WebSocket === "undefined"
  ) {
    const ws = await import("ws")
    ;(globalThis as { WebSocket?: unknown }).WebSocket = ws.default
  }
}
