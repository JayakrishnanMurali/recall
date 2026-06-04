import { RefreshCw } from "lucide-react"
import { PageContainer } from "@/components/page-container"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { seedFlashcards } from "@/lib/seed/dashboard"
import { getPatternBySlug } from "@/lib/seed/patterns"

export default function ReviewPage() {
  const dueFlashcards = seedFlashcards.filter((flashcard) => (flashcard.dueCount ?? 0) > 0)

  return (
    <PageContainer
      title="Review"
      description="Active recall — cards open blank. Attempt from memory before revealing."
    >
      <Card className="mb-6 border-l-[3px] border-l-primary bg-primary/[0.06]">
        <CardContent className="flex items-center gap-3 py-4">
          <RefreshCw className="size-4 text-primary" aria-hidden />
          <p className="text-sm text-foreground/90">
            {dueFlashcards.length} flashcards due today. Problem reviews are interleaved
            into your{" "}
            <span className="text-foreground">Today</span> session.
          </p>
        </CardContent>
      </Card>

      <Card className="overflow-hidden py-0">
        <div className="divide-y divide-border">
          {dueFlashcards.map((flashcard) => {
            const pattern = getPatternBySlug(flashcard.patternSlug)
            return (
              <div key={flashcard.id} className="flex items-center gap-4 px-4 py-3">
                <Badge variant="outline" className="w-20 justify-center font-mono text-[10px] tracking-wide">
                  {flashcard.type}
                </Badge>
                <span className="flex-1 truncate text-sm">{flashcard.front}</span>
                <span className="hidden text-xs text-muted-foreground sm:inline">
                  {pattern?.name}
                </span>
                <span className="font-mono text-[11px] text-muted-foreground">
                  {flashcard.dueCount} due
                </span>
              </div>
            )
          })}
        </div>
      </Card>
    </PageContainer>
  )
}
