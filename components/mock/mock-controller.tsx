"use client"

import { useState } from "react"
import { Play, Trophy, Check, X, Clock, Maximize, RotateCcw } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { MockRunner, type MockProblem, type MockSummary } from "./mock-runner"
import { useCompanies, useCompanyProblems } from "@/lib/hooks/use-today-session"
import { cn } from "@/lib/utils"

type Difficulty = "Any" | "Easy" | "Medium" | "Hard"

const difficultyColor: Record<string, string> = {
  Easy: "text-primary",
  Medium: "text-warning",
  Hard: "text-destructive",
}

function clock(total: number) {
  const m = Math.floor(total / 60)
  const s = total % 60
  return `${m}m ${String(s).padStart(2, "0")}s`
}

function Choice<T extends string | number>({
  options,
  value,
  onChange,
  render,
}: {
  options: T[]
  value: T
  onChange: (value: T) => void
  render: (v: T) => string
}) {
  return (
    <div className="flex gap-1.5">
      {options.map((option) => (
        <button
          key={String(option)}
          onClick={() => onChange(option)}
          className={cn(
            "rounded-lg border px-3 py-1.5 text-sm transition-colors",
            value === option
              ? "border-primary/50 bg-primary/10 text-primary"
              : "border-border text-muted-foreground hover:border-border-strong",
          )}
        >
          {render(option)}
        </button>
      ))}
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-6 py-4">
      <span className="text-sm font-medium">{label}</span>
      {children}
    </div>
  )
}

export function MockController({ allProblems }: { allProblems: MockProblem[] }) {
  const [phase, setPhase] = useState<"setup" | "running" | "done">("setup")
  const [count, setCount] = useState(2)
  const [minutes, setMinutes] = useState(45)
  const [difficulty, setDifficulty] = useState<Difficulty>("Any")
  const [company, setCompany] = useState<string | null>(null)
  const [selected, setSelected] = useState<MockProblem[]>([])
  const [summary, setSummary] = useState<MockSummary | null>(null)

  const { data: companyData } = useCompanies()
  const companies = companyData?.companies ?? []
  const { data: companyProblemData } = useCompanyProblems(company)

  // Pull from a company's set when one is targeted, else the whole catalog.
  const sourcePool: MockProblem[] = company
    ? (companyProblemData?.problems ?? []).map((p) => ({
        slug: p.slug,
        title: p.title,
        difficulty: p.difficulty,
      }))
    : allProblems
  const pool = sourcePool.filter((p) => difficulty === "Any" || p.difficulty === difficulty)

  function start() {
    const shuffled = [...pool].sort(() => Math.random() - 0.5).slice(0, count)
    if (shuffled.length === 0) return
    setSelected(shuffled)
    setPhase("running")
  }

  if (phase === "running") {
    return (
      <MockRunner
        problems={selected}
        minutes={minutes}
        onFinish={(result) => {
          setSummary(result)
          setPhase("done")
        }}
      />
    )
  }

  if (phase === "done" && summary) {
    const tone = summary.score >= 80 ? "text-primary" : summary.score >= 50 ? "text-warning" : "text-destructive"
    return (
      <div className="mx-auto max-w-lg space-y-5">
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-primary/10">
              <Trophy className="size-6 text-primary" aria-hidden />
            </span>
            <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
              Mock score
            </p>
            <p className={cn("text-5xl font-semibold tracking-tight", tone)}>{summary.score}</p>
            <p className="text-sm text-muted-foreground">
              {summary.solvedCount} of {summary.total} solved · {clock(summary.timeUsedS)} used
            </p>
          </CardContent>
        </Card>

        <Card className="overflow-hidden py-0">
          <div className="divide-y divide-border">
            {summary.problems.map((p) => (
              <div key={p.slug} className="flex items-center gap-3 px-4 py-3">
                {p.accepted ? (
                  <Check className="size-4 text-primary" aria-hidden />
                ) : (
                  <X className="size-4 text-destructive" aria-hidden />
                )}
                <span className="flex-1 truncate text-sm">{p.title}</span>
                <span className={cn("font-mono text-xs", difficultyColor[p.difficulty])}>
                  {p.difficulty}
                </span>
              </div>
            ))}
          </div>
        </Card>

        <div className="flex justify-center">
          <Button variant="outline" onClick={() => setPhase("setup")}>
            <RotateCcw className="size-4" aria-hidden /> New mock
          </Button>
        </div>
      </div>
    )
  }

  // Setup
  return (
    <div className="mx-auto max-w-lg">
      <Card>
        <CardContent className="divide-y divide-border px-6 py-2">
          <Field label="Problems">
            <Choice options={[1, 2, 3, 4]} value={count} onChange={setCount} render={(v) => String(v)} />
          </Field>
          <Field label="Time limit">
            <Choice options={[30, 45, 60, 90]} value={minutes} onChange={setMinutes} render={(v) => `${v}m`} />
          </Field>
          <Field label="Difficulty">
            <Choice
              options={["Any", "Easy", "Medium", "Hard"] as Difficulty[]}
              value={difficulty}
              onChange={setDifficulty}
              render={(v) => v}
            />
          </Field>
          {companies.length > 0 ? (
            <div className="py-4">
              <span className="text-sm font-medium">Pull from</span>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <button
                  onClick={() => setCompany(null)}
                  className={cn(
                    "rounded-lg border px-3 py-1.5 text-sm transition-colors",
                    company === null
                      ? "border-primary/50 bg-primary/10 text-primary"
                      : "border-border text-muted-foreground hover:border-border-strong",
                  )}
                >
                  Whole catalog
                </button>
                {companies.map((c) => (
                  <button
                    key={c.slug}
                    onClick={() => setCompany(c.slug)}
                    className={cn(
                      "rounded-lg border px-3 py-1.5 text-sm transition-colors",
                      company === c.slug
                        ? "border-primary/50 bg-primary/10 text-primary"
                        : "border-border text-muted-foreground hover:border-border-strong",
                    )}
                  >
                    {c.name}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>

      <div className="mt-5 flex flex-col items-center gap-3">
        <Button size="lg" className="w-full" onClick={start} disabled={pool.length === 0}>
          <Play className="size-4" aria-hidden /> Start mock
        </Button>
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Maximize className="size-3.5" aria-hidden />
          Goes full screen. You can only leave after submitting.
        </p>
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Clock className="size-3.5" aria-hidden />
          {pool.length} problems available at this difficulty.
        </p>
      </div>
    </div>
  )
}
