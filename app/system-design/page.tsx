import { Network } from "lucide-react"
import { ComingSoon } from "@/components/coming-soon"

export default function SystemDesignPage() {
  return (
    <ComingSoon
      title="System Design"
      description="The design half of the FAANG loop — for mid/senior interviews."
      icon={Network}
      plannedPoints={[
        "A catalog of common design prompts (URL shortener, news feed, rate limiter, chat).",
        "Spaced repetition of building blocks: caching, sharding, queues, consistency tradeoffs.",
        "A structured scratchpad to practice the requirements → estimate → API → data → scale flow.",
      ]}
    />
  )
}
