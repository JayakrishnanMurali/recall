"use client"

import { useEffect, useState } from "react"
import { toast } from "sonner"
import { Check, X } from "lucide-react"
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
import { ClipboardGrader } from "./clipboard-grader"
import { cn } from "@/lib/utils"

/**
 * The DSA clipboard-validation panel (PRD v3 §04/§05): write an approach +
 * invariant and a complexity claim, copy a strict judge prompt, paste the JSON
 * verdict back. This is the DSA instance of the generalised {@link ClipboardGrader}
 * — two graders sharing the copy→paste→parse→record loop. No AI runs inside
 * Recall; it only parses and logs the verdict.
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
  const [approach, setApproach] = useState("")
  const [invariant, setInvariant] = useState("")
  const [approachVerdict, setApproachVerdict] = useState<
    { sound: boolean; gap?: string } | null
  >(null)

  // A plan of a sentence or two clears the editor gate (no LLM round-trip
  // required — articulation is the point).
  useEffect(() => {
    onApproachChange?.(approach.trim().length >= 15)
  }, [approach, onApproachChange])

  const [claimedTime, setClaimedTime] = useState("")
  const [claimedSpace, setClaimedSpace] = useState("")
  const [cxVerdict, setCxVerdict] = useState<{ ok: boolean; detail?: string } | null>(null)

  async function recordApproach(
    sound: boolean,
    gap?: string,
    predictedSound: boolean | null = null,
  ) {
    setApproachVerdict({ sound, gap })
    try {
      await apiFetch(`/api/validate/${slug}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "approach",
          text: approach,
          invariant,
          sound,
          gap,
          predictedSound,
        }),
      })
      if (sound) toast.success("Approach logged as sound.")
      else {
        toast.error("Logged as a conceptual error.")
        onConceptualMiss()
      }
      // Calibration nudge: you expected sound, the judge disagreed.
      if (predictedSound === true && !sound) {
        toast.warning("You expected sound — note the overconfidence.")
      }
    } catch {
      toast.error("Couldn't save the verdict.")
    }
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

  return (
    <div className="space-y-6">
      {/* Approach */}
      <section className="rounded-lg border border-border bg-elevated p-4">
        <p className="mb-2 text-xs text-muted-foreground">
          Write your plan and invariant <strong className="text-foreground">before</strong>{" "}
          you code. The highest-leverage habit in interview prep, and zero penalty.
        </p>
        <ClipboardGrader<{ sound: boolean; gap?: string }>
          copyLabel="Copy validation prompt"
          buildPrompt={() =>
            buildApproachPrompt({ title, difficulty, descriptionHtml, approach, invariant })
          }
          parseVerdict={(raw) => {
            const parsed = parseVerdictJson<{ sound: boolean; gap?: string }>(raw)
            return parsed && typeof parsed.sound === "boolean" ? parsed : null
          }}
          parseHint="a { sound, gap } verdict"
          pastePlaceholder='Paste the LLM JSON: { "sound": true, "gap": "" }'
          predictionPrompt="Before grading — do you think your approach is sound?"
          onVerdict={(verdict, predicted) => recordApproach(verdict.sound, verdict.gap, predicted)}
          manualActions={
            <>
              <span className="text-[11px] text-muted-foreground">or mark manually:</span>
              <Button
                size="sm"
                variant="ghost"
                className="h-7 px-2"
                onClick={() => recordApproach(true)}
              >
                <Check className="size-3.5 text-primary" aria-hidden /> Sound
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="h-7 px-2"
                onClick={() => recordApproach(false, "Marked unsound")}
              >
                <X className="size-3.5 text-destructive" aria-hidden /> Unsound
              </Button>
            </>
          }
          renderResult={
            approachVerdict ? (
              <div
                className={cn(
                  "rounded-md px-3 py-2 text-xs",
                  approachVerdict.sound
                    ? "bg-primary/10 text-primary"
                    : "bg-destructive/10 text-destructive",
                )}
              >
                {approachVerdict.sound
                  ? "Sound. Go code it."
                  : `Unsound: ${approachVerdict.gap || "see the gap"}`}
              </div>
            ) : null
          }
        >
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
            className="text-xs"
          />
        </ClipboardGrader>
      </section>

      {/* Complexity */}
      <section className="rounded-lg border border-border bg-elevated p-4">
        <p className="mb-2 text-xs text-muted-foreground">
          Claim your solution&apos;s complexity, then verify it against your code.
        </p>
        <ClipboardGrader<{
          time_ok: boolean
          space_ok: boolean
          actual_time?: string
          actual_space?: string
        }>
          copyLabel="Copy complexity prompt"
          buildPrompt={() => buildComplexityPrompt({ title, code, claimedTime, claimedSpace })}
          parseVerdict={(raw) => {
            const parsed = parseVerdictJson<{
              time_ok: boolean
              space_ok: boolean
              actual_time?: string
              actual_space?: string
            }>(raw)
            return parsed && typeof parsed.time_ok === "boolean" ? parsed : null
          }}
          parseHint="a { time_ok, space_ok, ... } verdict"
          pastePlaceholder='Paste: { "time_ok": true, "space_ok": true, "actual_time": "O(n)", "actual_space": "O(1)" }'
          onVerdict={(verdict) =>
            recordComplexity(
              verdict.time_ok,
              verdict.space_ok,
              verdict.actual_time,
              verdict.actual_space,
            )
          }
          manualActions={
            <Button
              size="sm"
              variant="ghost"
              className="h-7 px-2"
              onClick={() => recordComplexity(true, true)}
            >
              <Check className="size-3.5 text-primary" aria-hidden /> Both correct
            </Button>
          }
          renderResult={
            cxVerdict ? (
              <div
                className={cn(
                  "rounded-md px-3 py-2 text-xs",
                  cxVerdict.ok ? "bg-primary/10 text-primary" : "bg-destructive/10 text-destructive",
                )}
              >
                {cxVerdict.ok ? "Complexity confirmed." : `Mismatch. ${cxVerdict.detail}`}
              </div>
            ) : null
          }
        >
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
        </ClipboardGrader>
      </section>
    </div>
  )
}
