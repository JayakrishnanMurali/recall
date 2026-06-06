"use client"

import { useEffect, useState } from "react"
import { toast } from "sonner"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { apiFetch } from "@/lib/api"
import {
  buildDesignPrompt,
  buildStoryPrompt,
  buildExplanationPrompt,
  parseVerdictJson,
} from "@/lib/validation/prompts"
import { ClipboardGrader } from "./clipboard-grader"
import { CodeEditor } from "./code-editor"
import type { GradeVerdict } from "@/lib/types"
import { cn } from "@/lib/utils"

/** The shape every subjective grader returns (PRD v3 §04). */
interface GradeResult {
  scores: Record<string, number>
  verdict: GradeVerdict
  biggest_gap?: string
}

const verdictTone: Record<GradeVerdict, string> = {
  "no-hire": "bg-destructive/10 text-destructive",
  "lean-no": "bg-destructive/10 text-destructive",
  "lean-hire": "bg-warning/10 text-warning",
  hire: "bg-primary/10 text-primary",
  "strong-hire": "bg-primary/10 text-primary",
}

function parseGrade(raw: string): GradeResult | null {
  const parsed = parseVerdictJson<GradeResult>(raw)
  if (!parsed || typeof parsed.verdict !== "string" || typeof parsed.scores !== "object") {
    return null
  }
  return parsed
}

function GradeReadout({ result }: { result: GradeResult | null }) {
  if (!result) return null
  return (
    <div className={cn("space-y-1 rounded-md px-3 py-2 text-xs", verdictTone[result.verdict])}>
      <div className="font-semibold capitalize">{result.verdict.replace("-", " ")}</div>
      <div className="flex flex-wrap gap-x-3 gap-y-0.5 font-mono text-[10px] opacity-90">
        {Object.entries(result.scores).map(([dimension, score]) => (
          <span key={dimension}>
            {dimension} {score}/5
          </span>
        ))}
      </div>
      {result.biggest_gap ? (
        <div className="text-[11px]">Biggest gap: {result.biggest_gap}</div>
      ) : null}
    </div>
  )
}

async function recordGrade(
  slug: string,
  gradeKind: "design" | "explanation" | "story",
  result: GradeResult,
  answer: string,
  predictedPass: boolean | null,
  onGraded?: (weak: boolean) => void,
) {
  const weak = ["no-hire", "lean-no", "lean-hire"].includes(result.verdict)
  try {
    await apiFetch(`/api/validate/${slug}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: gradeKind,
        scores: result.scores,
        verdict: result.verdict,
        biggestGap: result.biggest_gap,
        answer,
        predictedPass,
      }),
    })
    if (weak) toast.error(`Logged a ${result.verdict}. Gap added to your errors.`)
    else toast.success(`Graded ${result.verdict}.`)
    // Surface a calibration nudge when the self-prediction missed the verdict.
    if (predictedPass === true && weak) {
      toast.warning("You expected a pass — note the overconfidence.")
    }
    onGraded?.(weak)
  } catch {
    toast.error("Couldn't save the verdict.")
  }
}

/** Shared "will this clear the bar?" prompt for the calibration capture. */
const PASS_PREDICTION = "Before grading — will this clear the senior bar (hire+)?"

// ── Explain (from-memory) panel — JS/React/Browser internals ────────────────

export function ExplainPanel({
  slug,
  title,
  prompt,
  onAnswerChange,
  onGraded,
}: {
  slug: string
  title: string
  prompt: string
  onAnswerChange?: (written: boolean) => void
  onGraded?: (weak: boolean) => void
}) {
  const [answer, setAnswer] = useState("")
  const [result, setResult] = useState<GradeResult | null>(null)
  useEffect(() => {
    onAnswerChange?.(answer.trim().length >= 30)
  }, [answer, onAnswerChange])

  return (
    <div className="space-y-3">
      <p className="text-xs text-muted-foreground">
        Explain it from memory, blank-first, no peeking. Then have your LLM grade the
        recalled explanation for correctness and depth.
      </p>
      <Textarea
        value={answer}
        onChange={(event) => setAnswer(event.target.value)}
        placeholder="Explain how it works, from memory…"
        className="h-48 resize-none text-sm"
      />
      <ClipboardGrader<GradeResult>
        copyLabel="Copy explanation grader"
        buildPrompt={() => buildExplanationPrompt({ title, prompt, answer })}
        parseVerdict={parseGrade}
        parseHint="a { scores, verdict, biggest_gap } grade"
        pastePlaceholder='Paste: { "scores": { "correctness": 4, ... }, "verdict": "hire", "biggest_gap": "" }'
        predictionPrompt={PASS_PREDICTION}
        onVerdict={(verdict, predicted) => {
          setResult(verdict)
          return recordGrade(slug, "explanation", verdict, answer, predicted, onGraded)
        }}
        renderResult={<GradeReadout result={result} />}
      >
        {null}
      </ClipboardGrader>
    </div>
  )
}

// ── Design-prompt panel — FE / general system design ────────────────────────

export function DesignPanel({
  slug,
  title,
  prompt,
  constraints,
  onAnswerChange,
  onGraded,
}: {
  slug: string
  title: string
  prompt: string
  constraints?: string
  onAnswerChange?: (written: boolean) => void
  onGraded?: (weak: boolean) => void
}) {
  const [answer, setAnswer] = useState("")
  const [result, setResult] = useState<GradeResult | null>(null)
  useEffect(() => {
    onAnswerChange?.(answer.trim().length >= 30)
  }, [answer, onAnswerChange])

  return (
    <div className="space-y-3">
      <p className="text-xs text-muted-foreground">
        Write your design: requirements, component model, data flow, tradeoffs, scaling.
        Then have your LLM score it against a senior bar and name the biggest gap.
      </p>
      <Textarea
        value={answer}
        onChange={(event) => setAnswer(event.target.value)}
        placeholder="Requirements, API and data model, components, data flow, tradeoffs, scaling…"
        className="h-64 resize-none text-sm"
      />
      <ClipboardGrader<GradeResult>
        copyLabel="Copy design grader"
        buildPrompt={() => buildDesignPrompt({ title, prompt, constraints, answer })}
        parseVerdict={parseGrade}
        parseHint="a { scores, verdict, biggest_gap } grade"
        pastePlaceholder='Paste: { "scores": { "requirements": 4, ... }, "verdict": "hire", "biggest_gap": "" }'
        predictionPrompt={PASS_PREDICTION}
        onVerdict={(verdict, predicted) => {
          setResult(verdict)
          return recordGrade(slug, "design", verdict, answer, predicted, onGraded)
        }}
        renderResult={<GradeReadout result={result} />}
      >
        {null}
      </ClipboardGrader>
    </div>
  )
}

// ── Behavioral STAR editor ──────────────────────────────────────────────────

export function StarEditor({
  slug,
  title,
  onAnswerChange,
  onGraded,
}: {
  slug: string
  title: string
  onAnswerChange?: (written: boolean) => void
  onGraded?: (weak: boolean) => void
}) {
  const [situation, setSituation] = useState("")
  const [task, setTask] = useState("")
  const [action, setAction] = useState("")
  const [resultText, setResultText] = useState("")
  const [result, setResult] = useState<GradeResult | null>(null)

  useEffect(() => {
    const filled = [situation, task, action, resultText].filter(
      (field) => field.trim().length >= 10,
    ).length
    onAnswerChange?.(filled >= 3)
  }, [situation, task, action, resultText, onAnswerChange])

  const fields: { label: string; value: string; set: (v: string) => void; hint: string }[] = [
    { label: "Situation", value: situation, set: setSituation, hint: "the context, briefly" },
    { label: "Task", value: task, set: setTask, hint: "your responsibility / the problem" },
    { label: "Action", value: action, set: setAction, hint: "what YOU did, be specific" },
    { label: "Result", value: resultText, set: setResultText, hint: "the impact, quantified" },
  ]

  const answer = `Situation: ${situation}\nTask: ${task}\nAction: ${action}\nResult: ${resultText}`

  return (
    <div className="space-y-3">
      <p className="text-xs text-muted-foreground">
        Tell it as STAR. Then have your LLM score structure, scope, impact, ownership and
        conflict against a senior bar. It trains the story without flattering it.
      </p>
      {fields.map((field) => (
        <div key={field.label} className="space-y-1">
          <Label className="text-[11px]">
            {field.label}
            <span className="ml-1.5 font-normal text-muted-foreground">· {field.hint}</span>
          </Label>
          <Textarea
            value={field.value}
            onChange={(event) => field.set(event.target.value)}
            placeholder={field.hint}
            className="h-20 resize-none text-sm"
          />
        </div>
      ))}
      <ClipboardGrader<GradeResult>
        copyLabel="Copy story grader"
        buildPrompt={() => buildStoryPrompt({ title, situation, task, action, result: resultText })}
        parseVerdict={parseGrade}
        parseHint="a { scores, verdict, biggest_gap } grade"
        pastePlaceholder='Paste: { "scores": { "structure": 4, ... }, "verdict": "hire", "biggest_gap": "" }'
        predictionPrompt={PASS_PREDICTION}
        onVerdict={(verdict, predicted) => {
          setResult(verdict)
          return recordGrade(slug, "story", verdict, answer, predicted, onGraded)
        }}
        renderResult={<GradeReadout result={result} />}
      >
        {null}
      </ClipboardGrader>
    </div>
  )
}

// ── Drill panel — blind-template Monaco ─────────────────────────────────────

export function DrillPanel({
  templateHint,
  code,
  onCodeChange,
  fontSize,
  tabWidth,
  minimap,
  wordWrap,
  vimMode,
}: {
  templateHint?: string
  code: string
  onCodeChange: (next: string) => void
  fontSize: number
  tabWidth: number
  minimap: boolean
  wordWrap: boolean
  vimMode: boolean
}) {
  return (
    <div className="flex h-full flex-col">
      <p className="border-b border-border px-4 py-2 text-[11px] text-muted-foreground">
        Reproduce the canonical template from memory, blind. {templateHint}
      </p>
      <div className="min-h-0 flex-1">
        <CodeEditor
          value={code}
          onChange={onCodeChange}
          fontSize={fontSize}
          tabWidth={tabWidth}
          minimap={minimap}
          wordWrap={wordWrap}
          vimMode={vimMode}
        />
      </div>
    </div>
  )
}
