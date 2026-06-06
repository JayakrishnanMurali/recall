"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Trophy, CircleSlash } from "lucide-react"
import {
  ExerciseWorkbench,
  type ExamControls,
  type WorkbenchContext,
  type WorkbenchExercise,
} from "@/components/solve/exercise-workbench"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Slider } from "@/components/ui/slider"
import { Textarea } from "@/components/ui/textarea"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { apiFetch } from "@/lib/api"
import type { MockType } from "@/lib/types"
import { cn } from "@/lib/utils"

export interface MockQuestion {
  exercise: WorkbenchExercise
  context: WorkbenchContext
}

function clock(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000))
  const m = Math.floor(total / 60)
  const s = total % 60
  return `${m}:${String(s).padStart(2, "0")}`
}

/**
 * Full-screen mock runner (HackerRank-style, our theme): drives the shared Solve
 * workbench one question at a time under a countdown + question palette (the
 * ExamControls HUD), then logs the outcome. Editor state per question persists in
 * the editor store, so jumping between questions keeps your code.
 */
export function MockRunner({
  mockId,
  type,
  scheduledAt,
  minutes,
  questions,
}: {
  mockId: string
  type: MockType
  scheduledAt: string
  minutes: number
  questions: MockQuestion[]
}) {
  const router = useRouter()
  const [index, setIndex] = useState(0)
  const [finishOpen, setFinishOpen] = useState(false)
  const [now, setNow] = useState<number | null>(null)

  useEffect(() => {
    setNow(Date.now())
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])

  const endMs = new Date(scheduledAt).getTime() + minutes * 60_000
  const remainingMs = now === null ? minutes * 60_000 : Math.max(0, endMs - now)
  const expired = remainingMs <= 0

  const current = questions[index]
  const exam: ExamControls = {
    index,
    total: questions.length,
    remaining: clock(remainingMs),
    expired,
    onPrev: () => setIndex((i) => Math.max(0, i - 1)),
    onNext: () => setIndex((i) => Math.min(questions.length - 1, i + 1)),
    onJump: (i) => setIndex(i),
    onFinish: () => setFinishOpen(true),
  }

  if (!current) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-background">
        <p className="text-sm text-muted-foreground">This mock has no questions.</p>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 z-50 bg-background">
      <ExerciseWorkbench
        key={current.exercise.slug}
        exercise={current.exercise}
        context={current.context}
        exam={exam}
      />
      <FinishDialog
        open={finishOpen}
        onOpenChange={setFinishOpen}
        mockId={mockId}
        type={type}
        onDone={() => router.push("/mocks")}
      />
    </div>
  )
}

function FinishDialog({
  open,
  onOpenChange,
  mockId,
  type,
  onDone,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  mockId: string
  type: MockType
  onDone: () => void
}) {
  const queryClient = useQueryClient()
  const [verdict, setVerdict] = useState<"pass" | "fail">("pass")
  const [score, setScore] = useState(70)
  const [notes, setNotes] = useState("")
  const [prefilled, setPrefilled] = useState(false)

  // Auto-compute solved/total from real submits when the dialog opens.
  const { data } = useQuery({
    queryKey: ["mock-score", mockId],
    queryFn: () => apiFetch<{ solved: number; total: number }>(`/api/mock/${mockId}`),
    enabled: open,
  })
  useEffect(() => {
    if (open && data && !prefilled) {
      const computed = data.total > 0 ? Math.round((data.solved / data.total) * 100) : 0
      setScore(computed)
      setVerdict(computed >= 70 ? "pass" : "fail")
      setPrefilled(true)
    }
  }, [open, data, prefilled])

  const log = useMutation({
    mutationFn: () =>
      apiFetch(`/api/mock/${mockId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          outcome: { verdict, score, solved: data?.solved ?? null, total: data?.total ?? null },
          notes: notes.trim() || null,
        }),
      }),
    onSuccess: () => {
      toast.success("Mock logged.")
      void queryClient.invalidateQueries({ queryKey: ["mocks"] })
      void queryClient.invalidateQueries({ queryKey: ["readiness"] })
      onDone()
    },
    onError: () => toast.error("Couldn't log the mock."),
  })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Finish mock</DialogTitle>
          <DialogDescription>
            {data
              ? `${data.solved}/${data.total} solved this session. Confirm the outcome — it feeds your company readiness.`
              : "Confirm the outcome — it feeds your company readiness."}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label className="text-xs">Verdict</Label>
            <div className="grid grid-cols-2 gap-2">
              <Button
                type="button"
                variant={verdict === "pass" ? "default" : "outline"}
                onClick={() => setVerdict("pass")}
                className={verdict === "pass" ? "" : "text-muted-foreground"}
              >
                <Trophy className="size-3.5" aria-hidden /> Pass
              </Button>
              <Button
                type="button"
                variant={verdict === "fail" ? "default" : "outline"}
                onClick={() => setVerdict("fail")}
                className={cn(
                  verdict === "fail" && "bg-destructive text-white hover:bg-destructive/90",
                  verdict !== "fail" && "text-muted-foreground",
                )}
              >
                <CircleSlash className="size-3.5" aria-hidden /> Fail
              </Button>
            </div>
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label className="text-xs">Score{type === "coding" ? " (auto from submits)" : ""}</Label>
              <span className="font-mono text-sm tabular-nums">{score}/100</span>
            </div>
            <Slider min={0} max={100} step={5} value={[score]} onValueChange={([v]) => setScore(v)} />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs" htmlFor="mock-finish-notes">
              Notes (optional)
            </Label>
            <Textarea
              id="mock-finish-notes"
              rows={3}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="What to drill before the real loop…"
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={log.isPending}>
            Keep going
          </Button>
          <Button onClick={() => log.mutate()} disabled={log.isPending}>
            {log.isPending ? "Saving…" : "Finish & log"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
