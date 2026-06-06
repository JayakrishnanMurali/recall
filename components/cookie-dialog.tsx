"use client"

import { useState } from "react"
import { toast } from "sonner"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Input } from "@/components/ui/input"
import { useAuthStore } from "@/lib/stores/auth-store"

/**
 * The only manual step in Recall (PRD §09): paste a fresh LeetCode session +
 * csrf cookie. Opens automatically on SESSION_EXPIRED and replays the queued
 * action after a successful, live-validated re-auth.
 */
export function CookieDialog() {
  const sessionExpired = useAuthStore((state) => state.sessionExpired)
  const resolveRetry = useAuthStore((state) => state.resolveRetry)
  const dismiss = useAuthStore((state) => state.dismiss)

  const [session, setSession] = useState("")
  const [csrf, setCsrf] = useState("")
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit() {
    if (!session.trim()) {
      toast.error("Paste your LEETCODE_SESSION value.")
      return
    }
    setSubmitting(true)
    try {
      const response = await fetch("/api/lc/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ session: session.trim(), csrf: csrf.trim() || undefined }),
      })
      const result = await response.json()
      if (result.valid) {
        toast.success(`Signed in as ${result.username}`)
        setSession("")
        setCsrf("")
        resolveRetry()
      } else {
        toast.error("That cookie didn't validate. Grab a fresh one and retry.")
      }
    } catch {
      toast.error("Couldn't reach LeetCode. Check your connection.")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={sessionExpired} onOpenChange={(open) => !open && dismiss()}>
      <DialogContent className="flex max-h-[85vh] flex-col overflow-hidden sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Reconnect LeetCode</DialogTitle>
          <DialogDescription>
            Your session expired. Paste a fresh cookie from leetcode.com (open
            DevTools, then Application, then Cookies). Stored encrypted, server-side only.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 space-y-4 overflow-y-auto py-2">
          <div className="space-y-1.5">
            <Label htmlFor="lc-session">LEETCODE_SESSION</Label>
            <Textarea
              id="lc-session"
              value={session}
              onChange={(event) => setSession(event.target.value)}
              placeholder="eyJhbGciOi…"
              className="h-24 resize-none break-all font-mono text-xs"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="lc-csrf">csrftoken</Label>
            <Input
              id="lc-csrf"
              value={csrf}
              onChange={(event) => setCsrf(event.target.value)}
              placeholder="optional if you pasted the full cookie above"
              className="font-mono text-xs"
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={dismiss} disabled={submitting}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={submitting}>
            {submitting ? "Validating…" : "Validate & save"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
