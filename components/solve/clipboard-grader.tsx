"use client"

import { useState, type ReactNode } from "react"
import { toast } from "sonner"
import { ClipboardCopy } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { apiFetch } from "@/lib/api"
import { parseVerdictJson } from "@/lib/validation/prompts"
import { useSettingsStore } from "@/lib/stores/settings-store"

async function copyToClipboard(text: string, llm: string) {
  try {
    await navigator.clipboard.writeText(text)
    toast.success(`Prompt copied. Paste into ${llm}, then bring back the JSON verdict.`)
  } catch {
    toast.error("Couldn't access the clipboard.")
  }
}

/**
 * The reusable clipboard-grader loop (PRD v3 §04/§05): build a strict judge
 * prompt → copy → paste the JSON verdict back → parse → record. No AI runs
 * inside Recall — it only parses and logs the verdict.
 *
 * Parameterised by:
 *  - `buildPrompt`  — produces the strict prompt for the current inputs.
 *  - `parseVerdict` — validates the pasted JSON into a typed verdict (or null).
 *  - `onVerdict`    — records the verdict (POSTs to the relevant endpoint).
 *  - `renderResult` — renders the recorded verdict.
 *
 * The DSA approach + complexity graders and the design/story/explanation
 * graders are all instances of this one component.
 */
export function ClipboardGrader<TVerdict>({
  copyLabel,
  buildPrompt,
  parseVerdict,
  parseHint,
  pastePlaceholder,
  onVerdict,
  predictionPrompt,
  manualActions,
  renderResult,
  children,
}: {
  /** Label on the "copy prompt" button. */
  copyLabel: string
  /** Build the strict judge prompt from the current panel inputs. */
  buildPrompt: () => string
  /** Validate the pasted JSON into a typed verdict, or null if unusable. */
  parseVerdict: (raw: string) => TVerdict | null
  /** Friendly description of the expected shape, shown when parsing fails. */
  parseHint: string
  pastePlaceholder: string
  /** Record the verdict — the caller POSTs and toasts. The second arg is the
   *  candidate's pre-verdict self-prediction (calibration), or null if unasked. */
  onVerdict: (verdict: TVerdict, predicted: boolean | null) => void | Promise<void>
  /** When set, asks the candidate to predict pass/fail BEFORE grading — the raw
   *  signal for the overconfidence metric (PRD §07 calibration). */
  predictionPrompt?: string
  /** Optional manual override buttons (e.g. "mark sound / unsound"). */
  manualActions?: ReactNode
  /** Render the last recorded verdict. */
  renderResult?: ReactNode
  /** Inputs rendered above the copy/paste controls (textareas, fields, …). */
  children: ReactNode
}) {
  const llm = useSettingsStore((state) => state.validationLlm)
  const [paste, setPaste] = useState("")
  const [predicted, setPredicted] = useState<boolean | null>(null)

  function applyPaste() {
    const parsed = parseVerdict(paste)
    if (!parsed) {
      toast.error(`Couldn't parse ${parseHint} from that.`)
      return
    }
    void onVerdict(parsed, predicted)
  }

  return (
    <div className="space-y-2">
      {children}
      {predictionPrompt ? (
        <div className="flex flex-wrap items-center gap-2 rounded-md border border-dashed border-border px-3 py-2">
          <span className="text-[11px] text-muted-foreground">{predictionPrompt}</span>
          <div className="ml-auto flex gap-1">
            <Button
              size="sm"
              variant={predicted === true ? "default" : "outline"}
              className="h-7 px-2.5 text-xs"
              onClick={() => setPredicted(true)}
            >
              Yes
            </Button>
            <Button
              size="sm"
              variant={predicted === false ? "default" : "outline"}
              className="h-7 px-2.5 text-xs"
              onClick={() => setPredicted(false)}
            >
              No
            </Button>
          </div>
        </div>
      ) : null}
      <div className="flex flex-wrap items-center gap-2 pt-1">
        <Button
          size="sm"
          variant="outline"
          onClick={() => void copyToClipboard(buildPrompt(), llm)}
        >
          <ClipboardCopy className="size-3.5" aria-hidden /> {copyLabel}
        </Button>
        <span className="text-[11px] text-muted-foreground">then paste the verdict below</span>
      </div>
      <Textarea
        value={paste}
        onChange={(event) => setPaste(event.target.value)}
        placeholder={pastePlaceholder}
        className="h-14 resize-none font-mono text-[11px]"
      />
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" onClick={applyPaste}>
          Apply verdict
        </Button>
        {manualActions}
      </div>
      {renderResult}
    </div>
  )
}

/** Tolerant JSON parse re-exported for callers building their own validators. */
export { parseVerdictJson }
export { apiFetch }
