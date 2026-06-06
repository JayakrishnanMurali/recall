"use client"

import { useState } from "react"
import { toast } from "sonner"
import { ClipboardCopy, Tag } from "lucide-react"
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
import type { TrackStory } from "@/lib/hooks/use-tracks"

interface StarFields {
  situation: string
  task: string
  action: string
  result: string
}

const FIELD_META: { key: keyof StarFields; label: string; hint: string }[] = [
  { key: "situation", label: "Situation", hint: "1–2 sentences of context." },
  { key: "task", label: "Task", hint: "Your specific responsibility." },
  { key: "action", label: "Action", hint: "What *you* did, 'I', not 'we'." },
  { key: "result", label: "Result", hint: "Quantified impact + what you learned." },
]

/**
 * Inline STAR drafting surface (PRD v3 §05 track 7). Four labeled fields + the
 * story's theme tags. The authoritative STAR submission + clipboard story-grader
 * loop lives in the solve workbench (owned by the solve agent) and writes the
 * `stories`/`attempts` rows; this editor is a lightweight local draft + a
 * "copy as STAR" helper so you can paste a recalled telling into an external
 * LLM grader yourself (no in-app AI — PRD §04). It deliberately does not write
 * the DB from this track-owned surface.
 */
export function StarEditor({
  story,
  competencyName,
  onClose,
}: {
  story: TrackStory
  competencyName: string
  onClose: () => void
}) {
  const [fields, setFields] = useState<StarFields>({
    situation: story.situation,
    task: story.task,
    action: story.action,
    result: story.result,
  })

  const update = (key: keyof StarFields, value: string) =>
    setFields((prev) => ({ ...prev, [key]: value }))

  const copyAsStar = async () => {
    const text = FIELD_META.map(
      ({ key, label }) => `${label}:\n${fields[key].trim() || "(empty)"}`,
    ).join("\n\n")
    try {
      await navigator.clipboard.writeText(`${story.title}\n\n${text}`)
      toast.success("STAR copied. Paste into your story grader.")
    } catch {
      toast.error("Couldn't copy to clipboard.")
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{story.title}</DialogTitle>
          <DialogDescription>
            {competencyName} · draft this story as Situation, Task, Action, Result.
          </DialogDescription>
        </DialogHeader>

        {story.themes.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {story.themes.map((theme) => (
              <span
                key={theme}
                className="flex items-center gap-1 rounded-full border border-border px-2 py-0.5 text-[10px] capitalize text-muted-foreground"
              >
                <Tag className="size-2.5" aria-hidden />
                {theme}
              </span>
            ))}
          </div>
        ) : null}

        <div className="space-y-4">
          {FIELD_META.map(({ key, label, hint }) => (
            <div key={key} className="space-y-1.5">
              <Label htmlFor={`star-${key}`} className="flex items-baseline gap-2">
                {label}
                <span className="text-[11px] font-normal text-muted-foreground">{hint}</span>
              </Label>
              <Textarea
                id={`star-${key}`}
                value={fields[key]}
                onChange={(event) => update(key, event.target.value)}
                rows={key === "action" ? 4 : 2}
                placeholder={hint}
              />
            </div>
          ))}
        </div>

        <p className="rounded-lg border border-border bg-elevated px-3 py-2 text-xs text-muted-foreground">
          Grading happens in the Solve workbench: open the behavioral exercise to
          submit a recalled telling and run the clipboard story-grader. Use{" "}
          <span className="text-foreground">Copy as STAR</span> to grade a draft
          externally.
        </p>

        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            Close
          </Button>
          <Button variant="outline" onClick={copyAsStar}>
            <ClipboardCopy className="size-3.5" aria-hidden /> Copy as STAR
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
