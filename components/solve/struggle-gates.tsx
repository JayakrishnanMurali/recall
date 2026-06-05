"use client"

import { useState } from "react"
import { Lock, Lightbulb, ListTree, BookOpen } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import type { StruggleTier } from "@/lib/types"
import { cn } from "@/lib/utils"

type GateTier = Exclude<StruggleTier, "approach">

export interface GatePattern {
  name: string
  trigger: string
  lessonMarkdown: string
  templateCode: string
}

function formatClock(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60)
  const s = totalSeconds % 60
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`
}

const tierRank: Record<StruggleTier, number> = {
  approach: 0,
  nudge: 1,
  hint: 2,
  solution: 3,
}

/**
 * The unlock ladder (PRD §04): nudge → hint → solution, each gated behind both
 * time AND effort. Revealing carries an (informational) penalty — the solve is
 * no longer unaided. The full solution requires an explicit "I'm stuck" confirm.
 */
export function StruggleGates({
  difficulty,
  elapsedSeconds,
  runAttempts,
  failedRuns,
  budgetMinutes,
  revealedTier,
  pattern,
  onReveal,
}: {
  difficulty: "Easy" | "Medium" | "Hard"
  elapsedSeconds: number
  runAttempts: number
  failedRuns: number
  budgetMinutes: number
  revealedTier: StruggleTier | null
  pattern: GatePattern | null
  onReveal: (tier: GateTier) => void
}) {
  const [viewing, setViewing] = useState<GateTier | null>(null)
  const [confirmSolution, setConfirmSolution] = useState(false)

  const revealed = revealedTier ? tierRank[revealedTier] : 0
  const nudgeBudget = budgetMinutes * 60

  const nudgeUnlocked = elapsedSeconds >= nudgeBudget && runAttempts >= 1
  const nudgeUsed = revealed >= tierRank.nudge
  const hintUnlocked =
    nudgeUsed && (elapsedSeconds >= nudgeBudget + 600 || failedRuns >= 2)
  const hintUsed = revealed >= tierRank.hint
  const solutionTimeReady = difficulty !== "Hard" || elapsedSeconds >= 5400
  // The solution is gated behind real additional effort after the hint, not just
  // taking the hint: a Hard needs 90 min or 3 failed runs; others need 10 min
  // past the nudge budget or 2 failed runs. The "I'm stuck" confirm is still an
  // explicit, deliberate final step on top of this.
  const solutionEffortMet =
    difficulty === "Hard"
      ? elapsedSeconds >= 5400 || failedRuns >= 3
      : elapsedSeconds >= nudgeBudget + 600 || failedRuns >= 2
  const solutionUnlocked = hintUsed && solutionEffortMet

  function openTier(tier: GateTier) {
    if (tier === "nudge") {
      if (!nudgeUnlocked) return
      if (!nudgeUsed) onReveal("nudge")
      setViewing("nudge")
    } else if (tier === "hint") {
      if (!hintUnlocked) return
      if (!hintUsed) onReveal("hint")
      setViewing("hint")
    } else {
      if (!solutionUnlocked) return
      if (revealed >= tierRank.solution) {
        setViewing("solution")
      } else {
        setConfirmSolution(true)
      }
    }
  }

  function confirmRevealSolution() {
    onReveal("solution")
    setConfirmSolution(false)
    setViewing("solution")
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-2 border-t border-border px-4 py-3">
        <GateBadge
          label="Nudge"
          icon={<Lightbulb className="size-3" aria-hidden />}
          unlocked={nudgeUnlocked}
          used={nudgeUsed}
          lockedHint={
            runAttempts < 1
              ? "run once + wait"
              : formatClock(Math.max(0, nudgeBudget - elapsedSeconds))
          }
          onClick={() => openTier("nudge")}
        />
        <GateBadge
          label="Hint"
          icon={<ListTree className="size-3" aria-hidden />}
          unlocked={hintUnlocked}
          used={hintUsed}
          lockedHint={!nudgeUsed ? "after nudge" : "+10 min / 2 fails"}
          onClick={() => openTier("hint")}
        />
        <GateBadge
          label="Solution"
          icon={<BookOpen className="size-3" aria-hidden />}
          unlocked={solutionUnlocked}
          used={revealed >= tierRank.solution}
          lockedHint={
            !hintUsed
              ? "after hint"
              : !solutionEffortMet
                ? difficulty === "Hard"
                  ? "90 min / 3 fails"
                  : "+10 min / 2 fails"
                : undefined
          }
          warn={!solutionTimeReady}
          onClick={() => openTier("solution")}
        />
        {revealedTier ? (
          <span className="ml-auto font-mono text-[10px] text-warning">
            aided · not counted as unaided
          </span>
        ) : null}
      </div>

      {/* Reveal viewer */}
      <Dialog open={viewing !== null} onOpenChange={(open) => !open && setViewing(null)}>
        <DialogContent className="flex max-h-[85vh] flex-col overflow-hidden sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>
              {viewing === "nudge" ? "Nudge" : viewing === "hint" ? "Hint" : "Solution"}
            </DialogTitle>
            <DialogDescription>
              {viewing === "nudge"
                ? "The pattern and its trigger. No code."
                : viewing === "hint"
                  ? "Step-by-step approach in prose. Still no code."
                  : "Reference template. This solve no longer counts as unaided."}
            </DialogDescription>
          </DialogHeader>
          <div className="flex-1 overflow-y-auto py-1 text-sm">
            {viewing === "nudge" && pattern ? (
              <p className="leading-relaxed">
                Reach for <strong className="text-primary">{pattern.name}</strong>.{" "}
                {pattern.trigger}
              </p>
            ) : null}
            {viewing === "hint" && pattern ? (
              <p className="leading-relaxed text-foreground/90">{pattern.lessonMarkdown}</p>
            ) : null}
            {viewing === "solution" && pattern ? (
              <pre className="overflow-x-auto rounded-lg border border-border bg-[#0c0f0e] p-4 font-mono text-[12.5px] leading-relaxed text-[#b9c2bd]">
                {pattern.templateCode}
              </pre>
            ) : null}
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setViewing(null)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Solution confirm */}
      <Dialog open={confirmSolution} onOpenChange={setConfirmSolution}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Reveal the full solution?</DialogTitle>
            <DialogDescription>
              {solutionTimeReady
                ? "This marks the problem learned, not solved. It won't count as an unaided solve, and it'll be requeued sooner."
                : "You're under the recommended struggle time for a Hard. Revealing now marks this learned-not-solved and dents readiness. Sure you're stuck?"}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setConfirmSolution(false)}>
              Keep trying
            </Button>
            <Button variant="destructive" onClick={confirmRevealSolution}>
              I&apos;m stuck, reveal
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

function GateBadge({
  label,
  icon,
  unlocked,
  used,
  lockedHint,
  warn,
  onClick,
}: {
  label: string
  icon: React.ReactNode
  unlocked: boolean
  used: boolean
  lockedHint?: string
  warn?: boolean
  onClick: () => void
}) {
  return (
    <button onClick={onClick} disabled={!unlocked} className="disabled:cursor-not-allowed">
      <Badge
        variant="outline"
        className={cn(
          "gap-1.5 font-mono text-[11px]",
          used
            ? "border-warning/50 text-warning"
            : unlocked
              ? "cursor-pointer border-primary/50 text-primary hover:bg-primary/10"
              : "text-muted-foreground",
        )}
      >
        {unlocked ? icon : <Lock className="size-3" aria-hidden />}
        {label}
        {used ? (
          <span>· used</span>
        ) : !unlocked && lockedHint ? (
          <span className={cn("tabular-nums", warn && "text-warning")}>{lockedHint}</span>
        ) : null}
      </Badge>
    </button>
  )
}
