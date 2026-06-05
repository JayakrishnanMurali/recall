"use client"

import { useEffect, useState } from "react"
import { toast } from "sonner"
import { Check, ClipboardCopy, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { apiFetch } from "@/lib/api"
import {
  buildApproachPrompt,
  buildComplexityPrompt,
  parseVerdictJson,
} from "@/lib/validation/prompts"
import { useSettingsStore } from "@/lib/stores/settings-store"
import { cn } from "@/lib/utils"

async function copy(text: string, llm: string) {
  try {
    await navigator.clipboard.writeText(text)
    toast.success(`Prompt copied. Paste into ${llm}, then bring back the JSON verdict.`)
  } catch {
    toast.error("Couldn't access the clipboard.")
  }
}

/**
 * The LLM-clipboard validation loop (PRD §05): write an approach/invariant or a
 * complexity claim, copy a strict judge prompt, paste the JSON verdict back. No
 * AI runs inside Recall — it only parses and logs the verdict.
 */
export function ValidationPanel({
  slug,
  title,
  difficulty,
  descriptionHtml,
  code,
  onConceptualMiss,
  onApproachChange,
}: {
  slug: string
  title: string
  difficulty: string
  descriptionHtml?: string
  code: string
  onConceptualMiss: () => void
  /** Fires when a usable approach has (or hasn't) been written — drives the
   *  approach-first editor gate in the workbench. */
  onApproachChange?: (written: boolean) => void
}) {
  const llm = useSettingsStore((state) => state.validationLlm)

  const [approach, setApproach] = useState("")
  const [invariant, setInvariant] = useState("")
  const [approachVerdict, setApproachVerdict] = useState<
    { sound: boolean; gap?: string } | null
  >(null)
  const [approachPaste, setApproachPaste] = useState("")

  // A plan of a sentence or two clears the editor gate (no LLM round-trip
  // required — articulation is the point).
  useEffect(() => {
    onApproachChange?.(approach.trim().length >= 15)
  }, [approach, onApproachChange])

  const [claimedTime, setClaimedTime] = useState("")
  const [claimedSpace, setClaimedSpace] = useState("")
  const [cxVerdict, setCxVerdict] = useState<{ ok: boolean; detail?: string } | null>(null)
  const [cxPaste, setCxPaste] = useState("")

  async function recordApproach(sound: boolean, gap?: string) {
    setApproachVerdict({ sound, gap })
    try {
      await apiFetch(`/api/validate/${slug}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "approach", text: approach, invariant, sound, gap }),
      })
      if (sound) toast.success("Approach logged as sound.")
      else {
        toast.error("Logged as a conceptual error.")
        onConceptualMiss()
      }
    } catch {
      toast.error("Couldn't save the verdict.")
    }
  }

  function applyApproachPaste() {
    const parsed = parseVerdictJson<{ sound: boolean; gap?: string }>(approachPaste)
    if (!parsed || typeof parsed.sound !== "boolean") {
      toast.error("Couldn't parse a { sound, gap } verdict from that.")
      return
    }
    void recordApproach(parsed.sound, parsed.gap)
  }

  async function recordComplexity(
    timeOk: boolean,
    spaceOk: boolean,
    actualTime?: string,
    actualSpace?: string,
  ) {
    const ok = timeOk && spaceOk
    setCxVerdict({
      ok,
      detail: ok ? undefined : `actual time ${actualTime ?? "?"}, space ${actualSpace ?? "?"}`,
    })
    try {
      await apiFetch(`/api/validate/${slug}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "complexity",
          claimedTime,
          claimedSpace,
          timeOk,
          spaceOk,
          actualTime,
          actualSpace,
        }),
      })
      if (ok) toast.success("Complexity confirmed.")
      else {
        toast.error("Logged as complexity-miss.")
        onConceptualMiss()
      }
    } catch {
      toast.error("Couldn't save the verdict.")
    }
  }

  function applyCxPaste() {
    const parsed = parseVerdictJson<{
      time_ok: boolean
      space_ok: boolean
      actual_time?: string
      actual_space?: string
    }>(cxPaste)
    if (!parsed || typeof parsed.time_ok !== "boolean") {
      toast.error("Couldn't parse a { time_ok, space_ok, ... } verdict.")
      return
    }
    void recordComplexity(
      parsed.time_ok,
      parsed.space_ok,
      parsed.actual_time,
      parsed.actual_space,
    )
  }

  return (
    <div className="space-y-6">
      {/* Approach */}
      <section className="rounded-lg border border-border bg-elevated p-4">
        <p className="mb-2 text-xs text-muted-foreground">
          Write your plan and invariant <strong className="text-foreground">before</strong>{" "}
          you code. The highest-leverage habit in interview prep, and zero penalty.
        </p>
        <Textarea
          value={approach}
          onChange={(event) => setApproach(event.target.value)}
          placeholder="My approach…"
          className="h-20 resize-none text-xs"
        />
        <Input
          value={invariant}
          onChange={(event) => setInvariant(event.target.value)}
          placeholder="Invariant the solution maintains…"
          className="mt-2 text-xs"
        />
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() =>
              copy(
                buildApproachPrompt({ title, difficulty, descriptionHtml, approach, invariant }),
                llm,
              )
            }
          >
            <ClipboardCopy className="size-3.5" aria-hidden /> Copy validation prompt
          </Button>
          <span className="text-[11px] text-muted-foreground">then paste the verdict ↓</span>
        </div>
        <Textarea
          value={approachPaste}
          onChange={(event) => setApproachPaste(event.target.value)}
          placeholder='Paste the LLM JSON: { "sound": true, "gap": "" }'
          className="mt-2 h-14 resize-none font-mono text-[11px]"
        />
        <div className="mt-2 flex items-center gap-2">
          <Button size="sm" onClick={applyApproachPaste}>
            Apply verdict
          </Button>
          <span className="text-[11px] text-muted-foreground">or mark manually:</span>
          <Button size="sm" variant="ghost" className="h-7 px-2" onClick={() => recordApproach(true)}>
            <Check className="size-3.5 text-primary" aria-hidden /> Sound
          </Button>
          <Button size="sm" variant="ghost" className="h-7 px-2" onClick={() => recordApproach(false, "Marked unsound")}>
            <X className="size-3.5 text-destructive" aria-hidden /> Unsound
          </Button>
        </div>
        {approachVerdict ? (
          <div
            className={cn(
              "mt-2 rounded-md px-3 py-2 text-xs",
              approachVerdict.sound ? "bg-primary/10 text-primary" : "bg-destructive/10 text-destructive",
            )}
          >
            {approachVerdict.sound
              ? "Sound. Go code it."
              : `Unsound: ${approachVerdict.gap || "see the gap"}`}
          </div>
        ) : null}
      </section>

      {/* Complexity */}
      <section className="rounded-lg border border-border bg-elevated p-4">
        <p className="mb-2 text-xs text-muted-foreground">
          Claim your solution&apos;s complexity, then verify it against your code.
        </p>
        <div className="flex gap-2">
          <div className="flex-1 space-y-1">
            <Label className="text-[11px]">Time</Label>
            <Input
              value={claimedTime}
              onChange={(event) => setClaimedTime(event.target.value)}
              placeholder="O(n)"
              className="font-mono text-xs"
            />
          </div>
          <div className="flex-1 space-y-1">
            <Label className="text-[11px]">Space</Label>
            <Input
              value={claimedSpace}
              onChange={(event) => setClaimedSpace(event.target.value)}
              placeholder="O(1)"
              className="font-mono text-xs"
            />
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => copy(buildComplexityPrompt({ title, code, claimedTime, claimedSpace }), llm)}
          >
            <ClipboardCopy className="size-3.5" aria-hidden /> Copy complexity prompt
          </Button>
        </div>
        <Textarea
          value={cxPaste}
          onChange={(event) => setCxPaste(event.target.value)}
          placeholder='Paste: { "time_ok": true, "space_ok": true, "actual_time": "O(n)", "actual_space": "O(1)" }'
          className="mt-2 h-14 resize-none font-mono text-[11px]"
        />
        <div className="mt-2 flex items-center gap-2">
          <Button size="sm" onClick={applyCxPaste}>
            Apply verdict
          </Button>
          <Button size="sm" variant="ghost" className="h-7 px-2" onClick={() => recordComplexity(true, true)}>
            <Check className="size-3.5 text-primary" aria-hidden /> Both correct
          </Button>
        </div>
        {cxVerdict ? (
          <div
            className={cn(
              "mt-2 rounded-md px-3 py-2 text-xs",
              cxVerdict.ok ? "bg-primary/10 text-primary" : "bg-destructive/10 text-destructive",
            )}
          >
            {cxVerdict.ok ? "Complexity confirmed." : `Mismatch. ${cxVerdict.detail}`}
          </div>
        ) : null}
      </section>
    </div>
  )
}
