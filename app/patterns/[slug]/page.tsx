import Link from "next/link"
import { notFound } from "next/navigation"
import { AlertTriangle, ArrowLeft, Zap } from "lucide-react"
import { PageContainer } from "@/components/page-container"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { CodeBlock } from "@/components/code-block"
import { MasteryBar } from "@/components/mastery-bar"
import { getPatternBySlug, seedPatterns } from "@/lib/seed/patterns"
import { seedProblems } from "@/lib/seed/sheets"
import { seedFlashcards } from "@/lib/seed/dashboard"

export function generateStaticParams() {
  return seedPatterns.map((pattern) => ({ slug: pattern.slug }))
}

export default async function PatternDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const pattern = getPatternBySlug(slug)
  if (!pattern) notFound()

  const archetypes = seedProblems.filter(
    (problem) => problem.primaryPatternSlug === pattern.slug,
  )
  const flashcards = seedFlashcards.filter(
    (flashcard) => flashcard.patternSlug === pattern.slug,
  )
  const dueFlashcards = flashcards.reduce(
    (sum, flashcard) => sum + (flashcard.dueCount ?? 0),
    0,
  )

  return (
    <PageContainer
      title={pattern.name}
      actions={
        <Button asChild variant="ghost" size="sm">
          <Link href="/patterns">
            <ArrowLeft className="size-4" aria-hidden /> Patterns
          </Link>
        </Button>
      }
    >
      <div className="mb-8 flex items-center gap-4">
        <MasteryBar mastery={pattern.mastery} />
        <span className="font-mono text-sm text-muted-foreground">
          mastery {pattern.mastery}
        </span>
        <Separator orientation="vertical" className="h-4" />
        <span className="font-mono text-sm text-muted-foreground">
          {pattern.problemsSolved} solved
        </span>
        <Separator orientation="vertical" className="h-4" />
        <span className="font-mono text-sm text-muted-foreground">
          {pattern.complexity.time} · {pattern.complexity.space}
        </span>
      </div>

      <section className="space-y-8">
        <div>
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Lesson
          </h2>
          <p className="leading-relaxed text-foreground/90">{pattern.lessonMarkdown}</p>
          <div className="mt-4 rounded-lg border border-l-[3px] border-border border-l-primary bg-primary/[0.06] px-4 py-3">
            <p className="font-mono text-xs uppercase tracking-wide text-primary">
              Recall trigger
            </p>
            <p className="mt-1 text-sm text-foreground/90">{pattern.trigger}</p>
          </div>
        </div>

        <div>
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Template
          </h2>
          <CodeBlock code={pattern.templateCode} />
        </div>

        <div>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Archetypes
          </h2>
          <div className="flex flex-wrap gap-2">
            {archetypes.map((problem) => (
              <Button
                key={problem.id}
                asChild
                variant="outline"
                size="sm"
                className="font-normal"
              >
                <Link href={`/solve/${problem.lcSlug}`}>{problem.title}</Link>
              </Button>
            ))}
          </div>
        </div>

        <div>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Pitfalls
          </h2>
          <ul className="space-y-2">
            {pattern.pitfalls.map((pitfall, index) => (
              <li key={index} className="flex gap-2 text-sm text-foreground/90">
                <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
                {pitfall}
              </li>
            ))}
          </ul>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Zap className="size-4 text-info" aria-hidden /> Flashcards
            </CardTitle>
          </CardHeader>
          <CardContent className="flex items-center justify-between">
            <div className="flex flex-wrap gap-2">
              {flashcards.map((flashcard) => (
                <Badge key={flashcard.id} variant="outline" className="font-normal">
                  {flashcard.type}
                </Badge>
              ))}
              {flashcards.length === 0 ? (
                <span className="text-sm text-muted-foreground">No flashcards yet.</span>
              ) : null}
            </div>
            {dueFlashcards > 0 ? (
              <Button asChild size="sm">
                <Link href="/review">review {dueFlashcards} due</Link>
              </Button>
            ) : null}
          </CardContent>
        </Card>
      </section>
    </PageContainer>
  )
}
