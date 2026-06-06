import { Fragment, type ReactNode } from "react"
import { cn } from "@/lib/utils"

/**
 * A deliberately small markdown renderer for authored lesson/pitfall copy
 * (PRD v3 §05/§09). The repo ships no markdown dependency, and lesson bodies
 * use only a known subset: headings, paragraphs, bold/italic/inline-code, and
 * `-`/`*`/`1.` lists. Fenced ``` blocks in lessons are handled separately via
 * the Shiki CodeBlock in lesson-view; here we treat any stray fence as plain.
 *
 * This is a Server Component (no client JS) so it composes with CodeBlock.
 */

/** Render inline spans: **bold**, *italic*, `code`. */
function renderInline(text: string): ReactNode {
  // Split on the inline tokens while keeping the delimiters.
  const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g)
  return tokens.map((token, index) => {
    if (token.startsWith("**") && token.endsWith("**")) {
      return (
        <strong key={index} className="font-semibold text-foreground">
          {token.slice(2, -2)}
        </strong>
      )
    }
    if (token.startsWith("`") && token.endsWith("`")) {
      return (
        <code
          key={index}
          className="rounded bg-foreground/10 px-1 py-0.5 font-mono text-[0.85em]"
        >
          {token.slice(1, -1)}
        </code>
      )
    }
    if (token.startsWith("*") && token.endsWith("*") && token.length > 1) {
      return (
        <em key={index} className="italic">
          {token.slice(1, -1)}
        </em>
      )
    }
    return <Fragment key={index}>{token}</Fragment>
  })
}

export function Markdown({
  source,
  className,
}: {
  source: string
  className?: string
}) {
  const lines = source.replace(/\r\n/g, "\n").split("\n")
  const blocks: ReactNode[] = []

  let paragraph: string[] = []
  let listItems: ReactNode[] = []
  let listOrdered = false

  const flushParagraph = () => {
    if (paragraph.length === 0) return
    blocks.push(
      <p key={`p-${blocks.length}`} className="leading-relaxed">
        {renderInline(paragraph.join(" "))}
      </p>,
    )
    paragraph = []
  }

  const flushList = () => {
    if (listItems.length === 0) return
    const Tag = listOrdered ? "ol" : "ul"
    blocks.push(
      <Tag
        key={`list-${blocks.length}`}
        className={cn(
          "space-y-1 pl-5",
          listOrdered ? "list-decimal" : "list-disc",
        )}
      >
        {listItems}
      </Tag>,
    )
    listItems = []
  }

  for (const rawLine of lines) {
    const line = rawLine.trimEnd()

    if (line.trim() === "") {
      flushParagraph()
      flushList()
      continue
    }

    const heading = /^(#{1,6})\s+(.*)$/.exec(line)
    if (heading) {
      flushParagraph()
      flushList()
      const level = heading[1].length
      const sizes: Record<number, string> = {
        1: "text-lg font-semibold",
        2: "text-base font-semibold",
        3: "text-sm font-semibold",
      }
      blocks.push(
        <p
          key={`h-${blocks.length}`}
          className={cn("text-foreground", sizes[level] ?? "text-sm font-semibold")}
        >
          {renderInline(heading[2])}
        </p>,
      )
      continue
    }

    const unordered = /^[-*]\s+(.*)$/.exec(line.trimStart())
    const ordered = /^\d+\.\s+(.*)$/.exec(line.trimStart())
    if (unordered || ordered) {
      flushParagraph()
      if (ordered && !listOrdered && listItems.length > 0) flushList()
      if (unordered && listOrdered && listItems.length > 0) flushList()
      listOrdered = Boolean(ordered)
      const content = (unordered ?? ordered)![1]
      listItems.push(
        <li key={`li-${listItems.length}`} className="leading-relaxed">
          {renderInline(content)}
        </li>,
      )
      continue
    }

    flushList()
    paragraph.push(line.trim())
  }

  flushParagraph()
  flushList()

  return (
    <div className={cn("space-y-3 text-sm text-muted-foreground", className)}>
      {blocks}
    </div>
  )
}
