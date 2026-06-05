"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Layers, Building2, ExternalLink } from "lucide-react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { SheetsBoard, type SheetView } from "./sheets-board"
import { CompaniesBoard } from "./companies-board"

/** Accepts a bare slug or a full LeetCode URL and extracts the problem slug. */
function parseSlug(input: string): string | null {
  const trimmed = input.trim()
  if (!trimmed) return null
  const urlMatch = trimmed.match(/leetcode\.com\/problems\/([a-z0-9-]+)/i)
  if (urlMatch) return urlMatch[1].toLowerCase()
  if (/^[a-z0-9-]+$/i.test(trimmed)) return trimmed.toLowerCase()
  return null
}

function OpenAnyProblem() {
  const router = useRouter()
  const [value, setValue] = useState("")
  const slug = parseSlug(value)
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        if (slug) router.push(`/solve/${slug}`)
      }}
      className="mb-5 flex items-center gap-2"
    >
      <Input
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder="Open any LeetCode problem — paste a slug or URL (e.g. accounts-merge)"
        className="h-9 max-w-md text-sm"
      />
      <Button type="submit" size="sm" variant="outline" disabled={!slug}>
        <ExternalLink className="size-3.5" aria-hidden /> Open
      </Button>
    </form>
  )
}

/**
 * Two ways to browse problems to practice: by sheet (your curriculum) or by
 * company (free-time, frequency-ranked). Both are independent of the daily
 * Today session, which is driven solely by your active sheet.
 */
export function BrowseTabs({ sheets }: { sheets: SheetView[] }) {
  return (
    <Tabs defaultValue="sheets">
      <OpenAnyProblem />
      <TabsList className="mb-6">
        <TabsTrigger value="sheets" className="gap-1.5">
          <Layers className="size-3.5" aria-hidden /> Sheets
        </TabsTrigger>
        <TabsTrigger value="companies" className="gap-1.5">
          <Building2 className="size-3.5" aria-hidden /> Companies
        </TabsTrigger>
      </TabsList>
      <TabsContent value="sheets">
        <SheetsBoard sheets={sheets} />
      </TabsContent>
      <TabsContent value="companies">
        <CompaniesBoard />
      </TabsContent>
    </Tabs>
  )
}
