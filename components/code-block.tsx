import { cn } from "@/lib/utils"
import { highlightCode, RECALL_CODE_LANGUAGES } from "@/lib/theme/shiki"

interface CodeBlockProps {
  code: string
  language?: (typeof RECALL_CODE_LANGUAGES)[number]
  className?: string
}

/**
 * Server component for static code (pattern templates, reference solutions).
 * Highlights with Shiki using the shared emerald theme. The `.recall-code`
 * wrapper styles Shiki's emitted <pre> (see globals.css).
 */
export async function CodeBlock({
  code,
  language = "javascript",
  className,
}: CodeBlockProps) {
  const html = await highlightCode(code, language)
  return (
    <div
      className={cn(
        "recall-code overflow-hidden rounded-lg border border-border bg-[#0c0f0e] text-[12.5px] leading-[1.7]",
        className,
      )}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}
