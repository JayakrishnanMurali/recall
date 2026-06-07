"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { KeyRound, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

/** GitHub mark (lucide v1 dropped its brand icons). */
function GithubIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
    </svg>
  );
}
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { signInWithGitHub } from "./actions";

export default function LoginPage() {
  // useSearchParams must sit under a Suspense boundary (Next build requirement).
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}

function LoginForm() {
  const params = useSearchParams();
  const next = params.get("next") || "/";
  const initialError = params.get("error");
  const [error, setError] = useState<string | null>(
    initialError ? "Couldn't sign you in. Please try again." : null,
  );
  const [passkeyPending, setPasskeyPending] = useState(false);

  async function signInWithPasskey() {
    setError(null);
    setPasskeyPending(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error: passkeyError } = await supabase.auth.signInWithPasskey();
      if (passkeyError) {
        setError(passkeyError.message || "Passkey sign-in failed.");
        setPasskeyPending(false);
        return;
      }
      // Full reload so the proxy/server pick up the new session cookie.
      window.location.assign(next.startsWith("/") ? next : "/");
    } catch {
      setError("Passkey sign-in was cancelled or isn't available on this device.");
      setPasskeyPending(false);
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background px-4">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_50%_at_50%_-10%,rgba(52,211,153,0.10),transparent_70%)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 [mask-image:radial-gradient(50%_40%_at_50%_30%,black,transparent)] bg-[linear-gradient(to_right,rgba(255,255,255,0.025)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.025)_1px,transparent_1px)] bg-[size:36px_36px]"
      />

      <div className="relative w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center gap-3 text-center">
          <span className="flex size-10 items-center justify-center rounded-xl bg-primary/15 text-lg font-bold text-primary ring-1 ring-primary/20">
            R
          </span>
          <div>
            <h1 className="text-lg font-semibold tracking-tight">Recall</h1>
            <p className="text-sm text-muted-foreground">Interview prep that sticks.</p>
          </div>
        </div>

        <Card className="border-border/80 shadow-xl shadow-black/20">
          <CardHeader>
            <CardTitle>Sign in</CardTitle>
            <CardDescription>
              Continue with GitHub, or use a passkey if you&apos;ve added one.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <form action={signInWithGitHub}>
              <Button type="submit" className="w-full">
                <GithubIcon className="size-4" /> Continue with GitHub
              </Button>
            </form>

            <div className="flex items-center gap-3 py-0.5">
              <span className="h-px flex-1 bg-border" />
              <span className="text-[11px] uppercase tracking-wider text-muted-foreground">or</span>
              <span className="h-px flex-1 bg-border" />
            </div>

            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={signInWithPasskey}
              disabled={passkeyPending}
            >
              {passkeyPending ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden /> Waiting for passkey…
                </>
              ) : (
                <>
                  <KeyRound className="size-4" aria-hidden /> Sign in with a passkey
                </>
              )}
            </Button>

            {error ? <p className="text-xs text-destructive">{error}</p> : null}
          </CardContent>
        </Card>

        <p className="mt-6 text-center text-xs text-muted-foreground">
          Access is invite-only. Add a passkey from the sidebar once you&apos;re in.
        </p>
      </div>
    </main>
  );
}
