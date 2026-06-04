import { cn } from "@/lib/utils"

/**
 * The 10-dot mastery indicator from the wireframes (PRD §11): filled emerald
 * dots for mastery/10, hollow for the rest.
 */
export function MasteryBar({
  mastery,
  className,
}: {
  mastery: number
  className?: string
}) {
  const filled = Math.round(Math.min(100, Math.max(0, mastery)) / 10)
  return (
    <div
      className={cn("flex items-center gap-1", className)}
      role="meter"
      aria-valuenow={mastery}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={`mastery ${mastery} of 100`}
    >
      {Array.from({ length: 10 }, (_, index) => (
        <span
          key={index}
          className={cn(
            "size-1.5 rounded-full",
            index < filled ? "bg-primary" : "bg-border-strong",
          )}
        />
      ))}
    </div>
  )
}
