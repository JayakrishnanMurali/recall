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
import { createSupabaseServiceClient } from "@/lib/supabase/server"
import { computeMastery } from "@/lib/stats/mastery"

export const dynamic = "force-dynamic"

export default async function PatternDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const supabase = createSupabaseServiceClient()

  const { data: pattern } = await supabase
    .from("patterns")
    .select("id, name, slug, lesson_md, template_code, trigger, time_cx, space_cx")
    .eq("slug", slug)
    .maybeSingle()
  if (!pattern) notFound()

  const [snapshot, { data: archetypes }, { data: flashcards }, { data: pitfallErrors }] =
    await Promise.all([
      computeMastery(supabase),
      supabase
        .from("problems")
        .select("lc_slug, title")
        .eq("primary_pattern_id", pattern.id),
      supabase.from("flashcards").select("id, type").eq("pattern_id", pattern.id),
      // Pitfalls grow from your own Error Engine (PRD §06).
      supabase
        .from("errors")
        .select("detail, problems!inner(primary_pattern_id)")
        .eq("problems.primary_pattern_id", pattern.id)
        .not("detail", "is", null)
        .order("created_at", { ascending: false })
        .limit(5),
    ])

  const mastery = snapshot.bySlug.get(slug)
  const flashcardList = flashcards ?? []
  // ref_id is polymorphic (no FK), so query the flashcard cards separately.
  const flashcardIds = flashcardList.map((f) => f.id)
  let dueFlashcards = 0
  if (flashcardIds.length > 0) {
    const { data: fcCards } = await supabase
      .from("cards")
      .select("due_at")
      .eq("ref_type", "flashcard")
      .in("ref_id", flashcardIds)
      .lte("due_at", new Date().toISOString())
    dueFlashcards = fcCards?.length ?? 0
  }
  const pitfalls = [
    ...new Set(
      (pitfallErrors ?? [])
        .map((e) => e.detail)
        .filter((d): d is string => Boolean(d)),
    ),
  ]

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
      <div className="mb-8 flex flex-wrap items-center gap-4">
        <MasteryBar mastery={mastery?.mastery ?? 0} />
        <span className="font-mono text-sm text-muted-foreground">
          mastery {mastery?.mastery ?? 0}
        </span>
        <Separator orientation="vertical" className="h-4" />
        <span className="font-mono text-sm text-muted-foreground">
          {mastery?.solved ?? 0} solved
        </span>
        <Separator orientation="vertical" className="h-4" />
        <span className="font-mono text-sm text-muted-foreground">
          {pattern.time_cx} · {pattern.space_cx}
        </span>
      </div>

      <section className="space-y-8">
        <div>
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Lesson
          </h2>
          <p className="leading-relaxed text-foreground/90">{pattern.lesson_md}</p>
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
          <CodeBlock code={pattern.template_code} />
        </div>

        <div>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Archetypes
          </h2>
          <div className="flex flex-wrap gap-2">
            {(archetypes ?? []).map((problem) => (
              <Button key={problem.lc_slug} asChild variant="outline" size="sm" className="font-normal">
                <Link href={`/solve/${problem.lc_slug}`}>{problem.title}</Link>
              </Button>
            ))}
          </div>
        </div>

        <div>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Pitfalls <span className="font-normal normal-case">· from your Error Engine</span>
          </h2>
          {pitfalls.length > 0 ? (
            <ul className="space-y-2">
              {pitfalls.map((pitfall, index) => (
                <li key={index} className="flex gap-2 text-sm text-foreground/90">
                  <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
                  {pitfall}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">
              No mistakes logged for this pattern yet — they accumulate as you solve.
            </p>
          )}
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Zap className="size-4 text-info" aria-hidden /> Flashcards
            </CardTitle>
          </CardHeader>
          <CardContent className="flex items-center justify-between">
            <div className="flex flex-wrap gap-2">
              {flashcardList.map((flashcard) => (
                <Badge key={flashcard.id} variant="outline" className="font-normal">
                  {flashcard.type}
                </Badge>
              ))}
              {flashcardList.length === 0 ? (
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
