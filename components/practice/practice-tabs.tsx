"use client"

import { Dumbbell, TimerReset } from "lucide-react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { DrillBoard } from "@/components/drill/drill-board"
import { MockController } from "@/components/mock/mock-controller"
import type { Difficulty } from "@/lib/types"

interface DrillPattern {
  slug: string
  name: string
  templateCode: string
  trigger: string
}
interface MockProblem {
  slug: string
  title: string
  difficulty: Difficulty
}

/**
 * Two ways to pressure-test recall: write a pattern's skeleton from memory
 * (blind drill), or solve under a live countdown (mock interview).
 */
export function PracticeTabs({
  patterns,
  problems,
}: {
  patterns: DrillPattern[]
  problems: MockProblem[]
}) {
  return (
    <Tabs defaultValue="drill">
      <TabsList className="mb-6">
        <TabsTrigger value="drill" className="gap-1.5">
          <Dumbbell className="size-3.5" aria-hidden /> Blind drill
        </TabsTrigger>
        <TabsTrigger value="mock" className="gap-1.5">
          <TimerReset className="size-3.5" aria-hidden /> Mock interview
        </TabsTrigger>
      </TabsList>
      <TabsContent value="drill">
        {patterns.length > 0 ? (
          <DrillBoard patterns={patterns} />
        ) : (
          <p className="text-sm text-muted-foreground">No patterns yet.</p>
        )}
      </TabsContent>
      <TabsContent value="mock">
        <MockController allProblems={problems} />
      </TabsContent>
    </Tabs>
  )
}
