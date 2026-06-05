"use client"

import { useMemo, useState } from "react"
import { toast } from "sonner"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Plus, Pencil, Trash2 } from "lucide-react"
import { PageContainer } from "@/components/page-container"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { apiFetch } from "@/lib/api"
import { cn } from "@/lib/utils"

const TYPES = ["trigger", "template", "complexity", "pitfall"] as const
type FlashcardType = (typeof TYPES)[number]

interface FlashcardRow {
  id: string
  type: FlashcardType
  front: string
  back: string
  patternId: string | null
  patternName: string | null
}
interface PatternOption {
  id: string
  name: string
  slug: string
}
interface FlashcardsResponse {
  flashcards: FlashcardRow[]
  patterns: PatternOption[]
}

const typeStyle: Record<FlashcardType, string> = {
  trigger: "border-primary/40 text-primary",
  template: "border-info/40 text-info",
  complexity: "border-warning/40 text-warning",
  pitfall: "border-destructive/40 text-destructive",
}

type Draft = {
  id: string | null
  patternId: string
  type: FlashcardType
  front: string
  back: string
}

const emptyDraft = (patternId: string): Draft => ({
  id: null,
  patternId,
  type: "trigger",
  front: "",
  back: "",
})

export default function FlashcardsPage() {
  const queryClient = useQueryClient()
  const { data, isLoading } = useQuery({
    queryKey: ["flashcards"],
    queryFn: () => apiFetch<FlashcardsResponse>("/api/flashcards"),
  })

  const flashcards = useMemo(() => data?.flashcards ?? [], [data])
  const patterns = data?.patterns ?? []
  const [filter, setFilter] = useState<FlashcardType | "all">("all")
  const [draft, setDraft] = useState<Draft | null>(null)
  const [pendingDelete, setPendingDelete] = useState<FlashcardRow | null>(null)

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["flashcards"] })
    queryClient.invalidateQueries({ queryKey: ["review-due"] })
  }

  const save = useMutation({
    mutationFn: (input: Draft) =>
      input.id
        ? apiFetch(`/api/flashcards/${input.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(input),
          })
        : apiFetch("/api/flashcards", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(input),
          }),
    onSuccess: (_result, input) => {
      toast.success(input.id ? "Card updated." : "Card created and queued for review.")
      setDraft(null)
      invalidate()
    },
    onError: () => toast.error("Couldn't save the card."),
  })

  const remove = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/flashcards/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      toast.success("Card deleted.")
      setPendingDelete(null)
      invalidate()
    },
    onError: () => toast.error("Couldn't delete the card."),
  })

  const visible =
    filter === "all" ? flashcards : flashcards.filter((card) => card.type === filter)

  function openNew() {
    setDraft(emptyDraft(patterns[0]?.id ?? ""))
  }
  function openEdit(card: FlashcardRow) {
    setDraft({
      id: card.id,
      patternId: card.patternId ?? patterns[0]?.id ?? "",
      type: card.type,
      front: card.front,
      back: card.back,
    })
  }

  const canSave =
    draft && draft.patternId && draft.front.trim() && draft.back.trim() && !save.isPending

  return (
    <PageContainer
      title="Cards"
      description="Author the retrieval flashcards (trigger, template, complexity, pitfall) that feed Review and your Today session."
      actions={
        <Button size="sm" onClick={openNew} disabled={patterns.length === 0}>
          <Plus className="size-3.5" aria-hidden /> New card
        </Button>
      }
    >
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <FilterChip active={filter === "all"} onClick={() => setFilter("all")}>
          All · {flashcards.length}
        </FilterChip>
        {TYPES.map((type) => {
          const count = flashcards.filter((c) => c.type === type).length
          return (
            <FilterChip key={type} active={filter === type} onClick={() => setFilter(type)}>
              {type} · {count}
            </FilterChip>
          )
        })}
      </div>

      <Card className="overflow-hidden py-0">
        {visible.length === 0 ? (
          <div className="px-4 py-12 text-center text-sm text-muted-foreground">
            {isLoading ? "Loading cards…" : "No cards here yet."}
          </div>
        ) : (
          <div className="divide-y divide-border">
            {visible.map((card) => (
              <div
                key={card.id}
                className="group flex items-start gap-4 px-4 py-3 transition-colors hover:bg-accent/40"
              >
                <Badge
                  variant="outline"
                  className={cn(
                    "mt-0.5 w-24 shrink-0 justify-center font-mono text-[10px] uppercase",
                    typeStyle[card.type],
                  )}
                >
                  {card.type}
                </Badge>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{card.front}</p>
                  <p className="truncate text-xs text-muted-foreground">{card.back}</p>
                </div>
                <span className="hidden shrink-0 text-xs text-muted-foreground sm:inline">
                  {card.patternName ?? "—"}
                </span>
                <div className="flex shrink-0 items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                  <Button size="icon" variant="ghost" className="size-7" onClick={() => openEdit(card)}>
                    <Pencil className="size-3.5" aria-hidden />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="size-7 text-destructive hover:text-destructive"
                    onClick={() => setPendingDelete(card)}
                  >
                    <Trash2 className="size-3.5" aria-hidden />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Create / edit dialog */}
      <Dialog open={draft !== null} onOpenChange={(open) => !open && setDraft(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{draft?.id ? "Edit card" : "New card"}</DialogTitle>
            <DialogDescription>
              The front is the cue you retrieve from; the back is the answer.
            </DialogDescription>
          </DialogHeader>
          {draft ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Pattern</Label>
                  <Select
                    value={draft.patternId}
                    onValueChange={(value) => setDraft({ ...draft, patternId: value })}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Pattern" />
                    </SelectTrigger>
                    <SelectContent>
                      {patterns.map((pattern) => (
                        <SelectItem key={pattern.id} value={pattern.id}>
                          {pattern.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Type</Label>
                  <Select
                    value={draft.type}
                    onValueChange={(value) => setDraft({ ...draft, type: value as FlashcardType })}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {TYPES.map((type) => (
                        <SelectItem key={type} value={type} className="capitalize">
                          {type}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="fc-front">Front (cue)</Label>
                <Textarea
                  id="fc-front"
                  value={draft.front}
                  onChange={(event) => setDraft({ ...draft, front: event.target.value })}
                  placeholder="the signal / question"
                  className="h-20 resize-none text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="fc-back">Back (answer)</Label>
                <Textarea
                  id="fc-back"
                  value={draft.back}
                  onChange={(event) => setDraft({ ...draft, back: event.target.value })}
                  placeholder="what you must recall"
                  className="h-28 resize-none font-mono text-sm"
                />
              </div>
            </div>
          ) : null}
          <DialogFooter>
            <Button variant="ghost" onClick={() => setDraft(null)} disabled={save.isPending}>
              Cancel
            </Button>
            <Button onClick={() => draft && save.mutate(draft)} disabled={!canSave}>
              {save.isPending ? "Saving…" : draft?.id ? "Save changes" : "Create card"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete confirm */}
      <Dialog open={pendingDelete !== null} onOpenChange={(open) => !open && setPendingDelete(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Delete this card?</DialogTitle>
            <DialogDescription>
              {pendingDelete?.front} — this also removes its review schedule. This can&apos;t be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setPendingDelete(null)} disabled={remove.isPending}>
              Keep it
            </Button>
            <Button
              variant="destructive"
              onClick={() => pendingDelete && remove.mutate(pendingDelete.id)}
              disabled={remove.isPending}
            >
              {remove.isPending ? "Deleting…" : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PageContainer>
  )
}

function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "rounded-full border px-3 py-1 font-mono text-[11px] capitalize transition-colors",
        active
          ? "border-primary/50 bg-primary/10 text-primary"
          : "border-border text-muted-foreground hover:text-foreground",
      )}
    >
      {children}
    </button>
  )
}
