"use client"

import { useQuery } from "@tanstack/react-query"
import { apiFetch } from "@/lib/api"

export interface SavedNote {
  recallTrigger: string | null
  invariant: string | null
  timeCx: string | null
  spaceCx: string | null
  updatedAt: string
}

export interface NoteResponse {
  note: SavedNote | null
  lastSolution: string | null
}

/** Your saved recall note + last accepted solution for a problem. */
export function useNote(slug: string) {
  return useQuery({
    queryKey: ["note", slug],
    queryFn: () => apiFetch<NoteResponse>(`/api/notes/${slug}`),
  })
}
