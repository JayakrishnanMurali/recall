"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";

async function resolveOrigin(): Promise<string> {
  const headerList = await headers();
  return (
    process.env.NEXT_PUBLIC_SITE_URL ??
    headerList.get("origin") ??
    `https://${headerList.get("host") ?? "localhost:3000"}`
  );
}

/**
 * Starts the GitHub OAuth flow (the bootstrap sign-in). Supabase returns the
 * provider URL; we redirect the browser to it. GitHub → Supabase → /auth/callback
 * (?code=…) which exchanges it for a session. PKCE verifier is stored as a cookie
 * by this server client.
 */
export async function signInWithGitHub() {
  const supabase = await createSupabaseServerClient();
  const origin = await resolveOrigin();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "github",
    options: { redirectTo: `${origin}/auth/callback` },
  });
  if (error || !data?.url) {
    redirect(`/login?error=${encodeURIComponent(error?.message ?? "oauth-failed")}`);
  }
  redirect(data.url);
}

/** Ends the session and returns to the login screen. */
export async function signOut() {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  redirect("/login");
}
