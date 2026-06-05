"use client"

import { useState } from "react"
import { toast } from "sonner"
import { ClipboardCopy, Eye, EyeOff, Check, X, Shuffle, Target, PenLine } from "lucide-react"
import { CodeEditor } from "@/components/solve/code-editor"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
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
  trigger: string
}

export function DrillBoard({ patterns }: { patterns: DrillPattern[] }) {
  const llm = useSettingsStore((state) => state.validationLlm)
  const editorPrefs = useSettingsStore((state) => state.editor)

  const [slug, setSlug] = useState(patterns[0]?.slug ?? "")
  const [code, setCode] = useState("")
  const [revealed, setRevealed] = useState(false)
  const [paste, setPaste] = useState("")
  const [verdict, setVerdict] = useState<{ sound: boolean; gap?: string } | null>(null)

  const pattern = patterns.find((p) => p.slug === slug)

  function reset(nextSlug: string) {
    setSlug(nextSlug)
    setCode("")
    setRevealed(false)
    setPaste("")
    setVerdict(null)
  }

  function shuffle() {
    const others = patterns.filter((p) => p.slug !== slug)
    const pick = others[Math.floor(Math.random() * others.length)] ?? patterns[0]
    if (pick) reset(pick.slug)
  }

  async function copyPrompt() {
    if (!pattern) return
    try {
      await navigator.clipboard.writeText(buildTemplatePrompt({ patternName: pattern.name, code }))
      toast.success(`Prompt copied. Paste into ${llm} to grade your skeleton.`)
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
    if (parsed.sound) toast.success("Skeleton correct. Muscle memory intact.")
    else toast.error("Gap in the skeleton. Drill it again.")
  }

  return (
    <div className="space-y-5">
      {/* Pattern picker + trigger cue */}
      <div className="space-y-3 rounded-2xl border border-border bg-card p-4 ring-1 ring-foreground/10">
        <div className="flex items-center justify-between gap-3">
          <Select value={slug} onValueChange={reset}>
            <SelectTrigger className="w-full sm:w-64">
              <SelectValue placeholder="Pick a pattern" />
            </SelectTrigger>
            <SelectContent>
              {patterns.map((p) => (
                <SelectItem key={p.slug} value={p.slug}>{p.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm" onClick={shuffle} className="shrink-0">
            <Shuffle className="size-3.5" aria-hidden /> Random
          </Button>
        </div>
        {pattern ? (
          <div className="flex items-start gap-2 border-t border-border pt-3 text-sm leading-relaxed">
            <Target className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
            <span className="text-muted-foreground">
              <span className="font-medium text-foreground">When you see:</span> {pattern.trigger}
            </span>
          </div>
        ) : null}
      </div>

      {/* Attempt + canonical compare */}
      <div className={cn("grid gap-4", revealed && "lg:grid-cols-2")}>
        <div className="overflow-hidden rounded-2xl border border-border ring-1 ring-foreground/10">
          <div className="flex items-center gap-2 border-b border-border bg-card px-4 py-2 text-xs font-medium">
            <PenLine className="size-3.5 text-primary" aria-hidden />
            Your attempt
            <span className="ml-auto font-normal text-muted-foreground">
              write {pattern?.name} from memory
            </span>
          </div>
          <div className="h-72">
            <CodeEditor
              value={code}
              onChange={setCode}
              fontSize={editorPrefs.fontSize}
              tabWidth={editorPrefs.tabWidth}
              minimap={false}
              wordWrap={editorPrefs.wordWrap}
            />
          </div>
        </div>

        {revealed && pattern ? (
          <div className="overflow-hidden rounded-2xl border border-primary/30 ring-1 ring-primary/15">
            <div className="flex items-center gap-2 border-b border-border bg-card px-4 py-2 text-xs font-medium">
              <Eye className="size-3.5 text-primary" aria-hidden />
              Canonical
              <span className="ml-auto font-normal text-muted-foreground">compare</span>
            </div>
            <div className="h-72">
              <CodeEditor
                value={pattern.templateCode}
                onChange={() => {}}
                readOnly
                fontSize={editorPrefs.fontSize}
                tabWidth={editorPrefs.tabWidth}
                minimap={false}
                wordWrap={editorPrefs.wordWrap}
              />
            </div>
          </div>
        ) : null}
      </div>

      {/* Verdict banner */}
      {verdict ? (
        <div
          className={cn(
            "flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm",
            verdict.sound ? "bg-primary/10 text-primary" : "bg-destructive/10 text-destructive",
          )}
        >
          {verdict.sound ? <Check className="size-4" aria-hidden /> : <X className="size-4" aria-hidden />}
          {verdict.sound ? "Correct skeleton. Muscle memory intact." : `Gap: ${verdict.gap || "see the verdict"}`}
        </div>
      ) : null}

      {/* Actions */}
      <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 ring-1 ring-foreground/10">
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" onClick={copyPrompt}>
            <ClipboardCopy className="size-3.5" aria-hidden /> Copy validation prompt
          </Button>
          <Button size="sm" variant="outline" onClick={() => setRevealed((v) => !v)}>
            {revealed ? <EyeOff className="size-3.5" aria-hidden /> : <Eye className="size-3.5" aria-hidden />}
            {revealed ? "Hide canonical" : "Reveal canonical"}
          </Button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Input
            value={paste}
            onChange={(event) => setPaste(event.target.value)}
            placeholder='Paste the verdict: { "sound": true, "gap": "" }'
            className="min-w-0 flex-1 font-mono text-[11px]"
          />
          <Button size="sm" variant="outline" onClick={applyVerdict}>
            Apply
          </Button>
          <span className="text-[11px] text-muted-foreground">or</span>
          <Button size="sm" variant="ghost" className="h-8 px-2" onClick={() => setVerdict({ sound: true })}>
            <Check className="size-3.5 text-primary" aria-hidden /> Correct
          </Button>
          <Button
            size="sm"
            variant="ghost"
            className="h-8 px-2"
            onClick={() => setVerdict({ sound: false, gap: "Marked as a gap" })}
          >
            <X className="size-3.5 text-destructive" aria-hidden /> Gap
          </Button>
        </div>
      </div>
    </div>
  )
}
