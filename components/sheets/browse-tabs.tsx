"use client"

import { Layers, Building2 } from "lucide-react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { SheetsBoard, type SheetView } from "./sheets-board"
import { CompaniesBoard } from "./companies-board"

/**
 * Two ways to browse problems to practice: by sheet (your curriculum) or by
 * company (free-time, frequency-ranked). Both are independent of the daily
 * Today session, which is driven solely by your active sheet.
 */
export function BrowseTabs({ sheets }: { sheets: SheetView[] }) {
  return (
    <Tabs defaultValue="sheets">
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
