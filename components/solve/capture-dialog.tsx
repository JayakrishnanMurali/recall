"use client"

import { useState } from "react"
import { toast } from "sonner"
import { CalendarClock } from "lucide-react"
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
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { apiFetch } from "@/lib/api"
import { formatInterval, type RecallGradeLabel } from "@/lib/fsrs/scheduler"
import { useSettingsStore } from "@/lib/stores/settings-store"
import type { SavedNote } from "@/lib/hooks/use-note"
import { cn } from "@/lib/utils"

const GRADES: { label: RecallGradeLabel; hint: string }[] = [
  { label: "Again", hint: "blanked / needed the solution" },
  { label: "Hard", hint: "struggled, eventually got it" },
  { label: "Good", hint: "solid, some effort" },
  { label: "Easy", hint: "instant recall" },
]

/**
 * The capture step (PRD §03 Capture / §06): on an Accepted submit, confirm the
 * recall grade (auto-suggested from struggle signals) and jot a recall note.
 * Saving runs FSRS and schedules the next review.
 */
export function CaptureDialog({
  open,
  onOpenChange,
  slug,
  suggestedGrade,
  defaultTrigger,
  existingNote,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  slug: string
  suggestedGrade: RecallGradeLabel
  defaultTrigger?: string
  existingNote?: SavedNote | null
}) {
  const targetRetention = useSettingsStore((state) => state.targetRetention)
  const autoSuggest = useSettingsStore((state) => state.autoSuggestGrade)

  const [grade, setGrade] = useState<RecallGradeLabel>(suggestedGrade)
  const [recallTrigger, setRecallTrigger] = useState(defaultTrigger ?? "")
  const [invariant, setInvariant] = useState("")
  const [timeCx, setTimeCx] = useState("")
  const [spaceCx, setSpaceCx] = useState("")
  const [saving, setSaving] = useState(false)
  const [scheduledLabel, setScheduledLabel] = useState<string | null>(null)

  // Prefill from any prior note each time the dialog opens (render-time reset on
  // the open transition), so a re-review edits your existing recall note instead
  // of starting blank.
  const [wasOpen, setWasOpen] = useState(false)
  if (open && !wasOpen) {
    setWasOpen(true)
    setGrade(suggestedGrade)
    setRecallTrigger(existingNote?.recallTrigger ?? defaultTrigger ?? "")
    setInvariant(existingNote?.invariant ?? "")
    setTimeCx(existingNote?.timeCx ?? "")
    setSpaceCx(existingNote?.spaceCx ?? "")
    setScheduledLabel(null)
  } else if (!open && wasOpen) {
    setWasOpen(false)
  }

  async function handleSave() {
    setSaving(true)
    try {
      const result = await apiFetch<{ intervalDays: number }>(`/api/capture/${slug}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          grade,
          targetRetention,
          recallTrigger,
          invariant,
          timeCx,
          spaceCx,
        }),
      })
      const label = formatInterval(result.intervalDays)
      setScheduledLabel(label)
      toast.success(`Card scheduled. Next review ${label}.`)
    } catch {
      toast.error("Couldn't schedule the card. Try again.")
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[85vh] flex-col overflow-hidden sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Capture · grade your recall</DialogTitle>
          <DialogDescription>
            How well did you recall this? FSRS uses your grade to schedule the next
            review.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 space-y-4 overflow-y-auto py-1">
          <div className="grid grid-cols-2 gap-2">
            {GRADES.map((option) => {
              const selected = grade === option.label
              const isSuggested = autoSuggest && option.label === suggestedGrade
              return (
                <button
                  key={option.label}
                  onClick={() => setGrade(option.label)}
                  className={cn(
                    "rounded-lg border px-3 py-2 text-left transition-colors",
                    selected
                      ? "border-primary bg-primary/10"
                      : "border-border hover:border-border-strong",
                  )}
                >
                  <div className="flex items-center gap-2 text-sm font-medium">
                    {option.label}
                    {isSuggested ? (
                      <span className="rounded-full bg-primary/15 px-1.5 text-[10px] text-primary">
                        suggested
                      </span>
                    ) : null}
                  </div>
                  <div className="text-[11px] text-muted-foreground">{option.hint}</div>
                </button>
              )
            })}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cap-trigger">Recall trigger</Label>
            <Input
              id="cap-trigger"
              value={recallTrigger}
              onChange={(event) => setRecallTrigger(event.target.value)}
              placeholder="the signal that means reach for this pattern"
              className="text-xs"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="cap-invariant">Invariant / key insight</Label>
            <Textarea
              id="cap-invariant"
              value={invariant}
              onChange={(event) => setInvariant(event.target.value)}
              placeholder="what makes the solution correct"
              className="h-16 resize-none text-xs"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="cap-time">Time complexity</Label>
              <Input
                id="cap-time"
                value={timeCx}
                onChange={(event) => setTimeCx(event.target.value)}
                placeholder="O(n)"
                className="font-mono text-xs"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cap-space">Space complexity</Label>
              <Input
                id="cap-space"
                value={spaceCx}
                onChange={(event) => setSpaceCx(event.target.value)}
                placeholder="O(1)"
                className="font-mono text-xs"
              />
            </div>
          </div>

          {scheduledLabel ? (
            <div className="flex items-center gap-2 rounded-lg border border-l-[3px] border-border border-l-primary bg-primary/[0.06] px-3 py-2 text-sm">
              <CalendarClock className="size-4 text-primary" aria-hidden />
              Next review {scheduledLabel}.
            </div>
          ) : null}
        </div>

        <DialogFooter>
          {scheduledLabel ? (
            <Button onClick={() => onOpenChange(false)}>Done</Button>
          ) : (
            <>
              <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={saving}>
                Skip
              </Button>
              <Button onClick={handleSave} disabled={saving}>
                {saving ? "Scheduling…" : "Save & schedule"}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
