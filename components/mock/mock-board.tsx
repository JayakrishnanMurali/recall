"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Check, ExternalLink, Play, RotateCcw, Timer } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"

export interface MockProblem {
  slug: string
  title: string
  difficulty: "Easy" | "Medium" | "Hard"
}

const difficultyColor: Record<string, string> = {
  Easy: "text-primary",
  Medium: "text-warning",
  Hard: "text-destructive",
}

function clock(total: number) {
  const m = Math.floor(total / 60)
  const s = total % 60
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`
}

/**
 * Timed mock-interview mode (PRD P1): pick a duration + problem set, then solve
 * under a live countdown. Problems open in new tabs so the clock keeps running.
 */
export function MockBoard({ problems }: { problems: MockProblem[] }) {
  const [phase, setPhase] = useState<"setup" | "running" | "done">("setup")
  const [count, setCount] = useState(2)
  const [minutes, setMinutes] = useState(45)
  const [difficulty, setDifficulty] = useState<"Any" | "Easy" | "Medium" | "Hard">("Any")

  const [selected, setSelected] = useState<MockProblem[]>([])
  const [doneSlugs, setDoneSlugs] = useState<Set<string>>(new Set())
  const [remaining, setRemaining] = useState(0)

  useEffect(() => {
    if (phase !== "running") return
    if (remaining <= 0) {
      setPhase("done")
      return
    }
    const id = setInterval(() => setRemaining((r) => r - 1), 1000)
    return () => clearInterval(id)
  }, [phase, remaining])

  function start() {
    const pool = problems.filter((p) => difficulty === "Any" || p.difficulty === difficulty)
    const shuffled = [...pool].sort(() => Math.random() - 0.5).slice(0, count)
    setSelected(shuffled)
    setDoneSlugs(new Set())
    setRemaining(minutes * 60)
    setPhase("running")
  }

  function toggleDone(slug: string) {
    setDoneSlugs((prev) => {
      const next = new Set(prev)
      if (next.has(slug)) next.delete(slug)
      else next.add(slug)
      return next
    })
  }

  if (phase === "setup") {
    return (
      <Card className="max-w-md">
        <CardContent className="space-y-5 py-6">
          <div className="flex items-center justify-between gap-4">
            <Label>Problems</Label>
            <Select value={String(count)} onValueChange={(v) => setCount(Number(v))}>
              <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
              <SelectContent>
                {[1, 2, 3, 4].map((n) => (
                  <SelectItem key={n} value={String(n)}>{n}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center justify-between gap-4">
            <Label>Time limit</Label>
            <Select value={String(minutes)} onValueChange={(v) => setMinutes(Number(v))}>
              <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
              <SelectContent>
                {[30, 45, 60, 90].map((m) => (
                  <SelectItem key={m} value={String(m)}>{m} min</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center justify-between gap-4">
            <Label>Difficulty</Label>
            <Select value={difficulty} onValueChange={(v) => setDifficulty(v as typeof difficulty)}>
              <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
              <SelectContent>
                {["Any", "Easy", "Medium", "Hard"].map((d) => (
                  <SelectItem key={d} value={d}>{d}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button className="w-full" onClick={start}>
            <Play className="size-4" aria-hidden /> Start mock
          </Button>
        </CardContent>
      </Card>
    )
  }

  if (phase === "done") {
    return (
      <Card className="max-w-md">
        <CardContent className="space-y-3 py-8 text-center">
          <p className="text-sm text-muted-foreground">Mock complete</p>
          <p className="text-3xl font-semibold tracking-tight">
            {doneSlugs.size} / {selected.length}
          </p>
          <p className="text-xs text-muted-foreground">marked solved in the window</p>
          <Button variant="outline" onClick={() => setPhase("setup")}>
            <RotateCcw className="size-4" aria-hidden /> New mock
          </Button>
        </CardContent>
      </Card>
    )
  }

  const low = remaining <= 60
  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="flex items-center justify-between py-5">
          <div className="flex items-center gap-2">
            <Timer className={cn("size-5", low ? "text-destructive" : "text-primary")} aria-hidden />
            <span className={cn("font-mono text-3xl font-semibold tabular-nums", low && "text-destructive")}>
              {clock(remaining)}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="font-mono text-sm text-muted-foreground">
              {doneSlugs.size} / {selected.length} done
            </span>
            <Button variant="outline" size="sm" onClick={() => setPhase("done")}>
              Finish
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card className="overflow-hidden py-0">
        <div className="divide-y divide-border">
          {selected.map((problem) => {
            const done = doneSlugs.has(problem.slug)
            return (
              <div key={problem.slug} className="flex items-center gap-4 px-4 py-3">
                <button
                  onClick={() => toggleDone(problem.slug)}
                  className={cn(
                    "flex size-5 items-center justify-center rounded-full border",
                    done ? "border-primary bg-primary/15 text-primary" : "border-border-strong text-transparent",
                  )}
                  aria-label="toggle done"
                >
                  <Check className="size-3.5" aria-hidden />
                </button>
                <span className={cn("flex-1 truncate text-sm", done && "text-muted-foreground line-through")}>
                  {problem.title}
                </span>
                <span className={cn("w-16 text-right font-mono text-xs", difficultyColor[problem.difficulty])}>
                  {problem.difficulty}
                </span>
                <Button asChild size="sm" variant="ghost">
                  <Link href={`/solve/${problem.slug}`} target="_blank">
                    Open <ExternalLink className="size-3.5" aria-hidden />
                  </Link>
                </Button>
              </div>
            )
          })}
        </div>
      </Card>
      <p className="text-xs text-muted-foreground">
        Problems open in new tabs so the clock keeps running. Mark each done as you finish.
      </p>
    </div>
  )
}
