"use client"

import { useActionState } from "react"
import { ArrowRight, Loader2, MailCheck } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { sendMagicLink, type MagicLinkState } from "./actions"

const initialState: MagicLinkState = { status: "idle" }

export default function LoginPage() {
  const [state, formAction, isPending] = useActionState(sendMagicLink, initialState)

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background px-4">
      {/* Subtle emerald glow + grid — the "classy" backdrop, kept faint. */}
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
          {state.status === "sent" ? (
            <CardContent className="flex flex-col items-center gap-4 py-10 text-center">
              <span className="flex size-11 items-center justify-center rounded-full bg-primary/15 text-primary">
                <MailCheck className="size-5" aria-hidden />
              </span>
              <div className="space-y-1">
                <p className="text-sm font-medium">Check your email</p>
                <p className="text-sm text-muted-foreground">
                  We sent a magic link to{" "}
                  <span className="font-medium text-foreground">{state.email}</span>. Open it
                  on this device to sign in.
                </p>
              </div>
              <form action={formAction} className="w-full">
                <input type="hidden" name="email" value="" />
                <Button type="submit" variant="ghost" size="sm" className="text-muted-foreground">
                  Use a different email
                </Button>
              </form>
            </CardContent>
          ) : (
            <>
              <CardHeader>
                <CardTitle>Sign in</CardTitle>
                <CardDescription>
                  Enter your email and we&apos;ll send you a magic link — no password.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form action={formAction} className="flex flex-col gap-4">
                  <div className="flex flex-col gap-2">
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      name="email"
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      autoFocus
                      required
                      placeholder="you@example.com"
                      defaultValue={state.email}
                      aria-invalid={state.status === "error"}
                      disabled={isPending}
                    />
                    {state.status === "error" ? (
                      <p className="text-xs text-destructive">{state.message}</p>
                    ) : null}
                  </div>
                  <Button type="submit" className="w-full" disabled={isPending}>
                    {isPending ? (
                      <>
                        <Loader2 className="size-4 animate-spin" aria-hidden /> Sending link…
                      </>
                    ) : (
                      <>
                        Send magic link <ArrowRight className="size-4" aria-hidden />
                      </>
                    )}
                  </Button>
                </form>
              </CardContent>
            </>
          )}
        </Card>

        <p className="mt-6 text-center text-xs text-muted-foreground">
          Access is invite-only. Magic links are sent to existing accounts only.
        </p>
      </div>
    </main>
  )
}
