import { MessagesSquare } from "lucide-react"
import { ComingSoon } from "@/components/coming-soon"

export default function BehavioralPage() {
  return (
    <ComingSoon
      title="Behavioral"
      description="The behavioral half of the FAANG loop — leadership-principle and STAR stories."
      icon={MessagesSquare}
      plannedPoints={[
        "A bank of your STAR stories, tagged to common themes (conflict, failure, leadership, ambiguity).",
        "Spaced repetition of stories so they stay sharp, reusing the existing FSRS engine.",
        "Company-specific prompts (e.g. Amazon leadership principles) mapped to your stories.",
      ]}
    />
  )
}
