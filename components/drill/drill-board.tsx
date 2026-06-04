"use client"

import { useState } from "react"
import { toast } from "sonner"
import { ClipboardCopy, Eye, EyeOff, Check, X } from "lucide-react"
import { CodeEditor } from "@/components/solve/code-editor"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { buildTemplatePrompt, parseVerdictJson } from "@/lib/validation/prompts"
import { useSettingsStore } from "@/lib/stores/settings-store"
import { cn } from "@/lib/utils"

export interface DrillPattern {
  slug: string
  name: string
  templateCode: string
}

/**
 * Blind-template drill (PRD §06 stretch): pick a pattern, type its skeleton from
 * scratch in Monaco, then grade it via the LLM-clipboard loop. Trains the
 * write-from-memory muscle that recognition (flashcards) can't.
 */
export function DrillBoard({ patterns }: { patterns: DrillPattern[] }) {
  const llm = useSettingsStore((state) => state.validationLlm)
  const editorPrefs = useSettingsStore((state) => state.editor)

  const [slug, setSlug] = useState(patterns[0]?.slug ?? "")
  const [code, setCode] = useState("")
  const [revealed, setRevealed] = useState(false)
  const [paste, setPaste] = useState("")
  const [verdict, setVerdict] = useState<{ sound: boolean; gap?: string } | null>(null)

  const pattern = patterns.find((p) => p.slug === slug)

  async function copyPrompt() {
    if (!pattern) return
    try {
      await navigator.clipboard.writeText(
        buildTemplatePrompt({ patternName: pattern.name, code }),
      )
      toast.success(`Prompt copied — paste into ${llm} to grade your skeleton.`)
    } catch {
      toast.error("Couldn't access the clipboard.")
    }
  }

  function applyVerdict() {
    const parsed = parseVerdictJson<{ sound: boolean; gap?: string }>(paste)
    if (!parsed || typeof parsed.sound !== "boolean") {
      toast.error("Couldn't parse a { sound, gap } verdict.")
      return
    }
    setVerdict(parsed)
    if (parsed.sound) toast.success("Skeleton correct — muscle memory intact.")
    else toast.error("Gap in the skeleton — drill it again.")
  }

  function reset(nextSlug: string) {
    setSlug(nextSlug)
    setCode("")
    setRevealed(false)
    setPaste("")
    setVerdict(null)
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Select value={slug} onValueChange={reset}>
          <SelectTrigger className="w-64">
            <SelectValue placeholder="Pick a pattern" />
          </SelectTrigger>
          <SelectContent>
            {patterns.map((p) => (
              <SelectItem key={p.slug} value={p.slug}>
                {p.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <span className="text-sm text-muted-foreground">
          Write the <strong className="text-foreground">{pattern?.name}</strong> skeleton
          from memory.
        </span>
      </div>

      <div className="h-72 overflow-hidden rounded-lg border border-border">
        <CodeEditor
          value={code}
          onChange={setCode}
          fontSize={editorPrefs.fontSize}
          tabWidth={editorPrefs.tabWidth}
          minimap={false}
          wordWrap={editorPrefs.wordWrap}
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" onClick={copyPrompt}>
          <ClipboardCopy className="size-3.5" aria-hidden /> Copy validation prompt
        </Button>
        <Button size="sm" variant="outline" onClick={() => setRevealed((v) => !v)}>
          {revealed ? <EyeOff className="size-3.5" aria-hidden /> : <Eye className="size-3.5" aria-hidden />}
          {revealed ? "Hide canonical" : "Reveal canonical"}
        </Button>
      </div>

      <div className="flex flex-wrap items-end gap-2">
        <Textarea
          value={paste}
          onChange={(event) => setPaste(event.target.value)}
          placeholder='Paste verdict: { "sound": true, "gap": "" }'
          className="h-14 flex-1 resize-none font-mono text-[11px]"
        />
        <Button size="sm" variant="outline" onClick={applyVerdict}>
          Apply
        </Button>
      </div>
      {verdict ? (
        <div
          className={cn(
            "flex items-center gap-1.5 rounded-md px-3 py-2 text-sm",
            verdict.sound ? "bg-primary/10 text-primary" : "bg-destructive/10 text-destructive",
          )}
        >
          {verdict.sound ? <Check className="size-4" aria-hidden /> : <X className="size-4" aria-hidden />}
          {verdict.sound ? "Correct skeleton." : `Gap: ${verdict.gap || "see verdict"}`}
        </div>
      ) : null}

      {revealed && pattern ? (
        <div>
          <p className="mb-2 text-xs uppercase tracking-wide text-muted-foreground">
            Canonical template
          </p>
          <pre className="overflow-x-auto rounded-lg border border-border bg-[#0c0f0e] p-4 font-mono text-[12.5px] leading-relaxed text-[#b9c2bd]">
            {pattern.templateCode}
          </pre>
        </div>
      ) : null}
    </div>
  )
}
