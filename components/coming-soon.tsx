import type { LucideIcon } from "lucide-react"
import { PageContainer } from "@/components/page-container"
import { Card } from "@/components/ui/card"

/**
 * Placeholder for tracks that are scoped but not built yet (System Design,
 * Behavioral). Keeps them visible in the interview loop without pretending
 * they're interactive.
 */
export function ComingSoon({
  title,
  description,
  icon: Icon,
  plannedPoints,
}: {
  title: string
  description: string
  icon: LucideIcon
  plannedPoints: string[]
}) {
  return (
    <PageContainer title={title} description={description}>
      <Card className="mx-auto flex max-w-xl flex-col items-center gap-4 px-8 py-16 text-center">
        <span className="flex size-12 items-center justify-center rounded-full bg-primary/10">
          <Icon className="size-6 text-primary" aria-hidden />
        </span>
        <div className="space-y-1">
          <p className="text-base font-medium">Coming soon</p>
          <p className="max-w-sm text-sm text-muted-foreground">
            This track isn&apos;t built yet. The FAANG loop is more than DSA, so it has a
            place here — scope is still being decided.
          </p>
        </div>
        {plannedPoints.length > 0 ? (
          <ul className="w-full max-w-sm space-y-1.5 text-left text-sm text-muted-foreground">
            {plannedPoints.map((point) => (
              <li key={point} className="flex items-start gap-2">
                <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary/50" aria-hidden />
                {point}
              </li>
            ))}
          </ul>
        ) : null}
      </Card>
    </PageContainer>
  )
}
