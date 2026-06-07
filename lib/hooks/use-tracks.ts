"use client"

import { useQuery } from "@tanstack/react-query"
import { apiFetch } from "@/lib/api"
import type { Difficulty, ExerciseKind, PlanPhase, TrackKind } from "@/lib/types"

/** One row on the Tracks board (`/api/tracks`). Readiness is layered in from
 * useReadiness.perTrack[slug] — this is just the catalog spine. */
export interface TrackSummary {
  slug: string
  name: string
  kind: TrackKind
  blurb: string
  position: number
  competencyCount: number
}

/** An exercise as shown under its competency in the track detail view. */
export interface TrackExercise {
  id: string
  kind: ExerciseKind
  /** Open target — a DSA exercise opens at /solve/<slug>. */
  slug: string
  title: string
  difficulty: Difficulty | null
  estimateMinutes: number
  topicTags: string[]
}

export interface TrackStory {
  id: string
  title: string
  themes: string[]
  situation: string
  task: string
  action: string
  result: string
  updatedAt: string | null
}

export interface LessonResource {
  kind: "video" | "visualization" | "article" | "docs" | "editorial" | "paper"
  label: string
  url: string
}

export interface TrackLesson {
  bodyMarkdown: string
  templateCode: string
  /** Server-rendered Shiki HTML (emerald theme) for templateCode, or null. */
  templateHtml: string | null
  pitfallsMarkdown: string
  /** Curated "Go deeper" links (videos, visualizations, articles). */
  resources: LessonResource[]
}

/** A competency inside a module, with its lesson/units/exercises/stories. */
export interface TrackCompetency {
  slug: string
  moduleSlug: string | null
  name: string
  description: string
  minEvidence: number
  weight: number
  position: number
  unitCount: number
  lesson: TrackLesson | null
  exercises: TrackExercise[]
  stories: TrackStory[]
}

export interface TrackModule {
  slug: string
  name: string
  phase: PlanPhase
  position: number
  competencies: TrackCompetency[]
}

export interface TrackDetail {
  track: {
    slug: string
    name: string
    kind: TrackKind
    blurb: string
  }
  modules: TrackModule[]
  orphanCompetencies: TrackCompetency[]
  competencyCount: number
}

/** The 11 tracks for the board (PRD v3 §05). */
export function useTracks() {
  return useQuery({
    queryKey: ["tracks"],
    queryFn: () => apiFetch<{ tracks: TrackSummary[] }>("/api/tracks"),
    staleTime: 1000 * 60 * 10,
  })
}

/** One track expanded into modules → competencies → lessons/units/exercises. */
export function useTrack(slug: string | null) {
  return useQuery({
    queryKey: ["track", slug],
    queryFn: () => apiFetch<TrackDetail>(`/api/tracks/${slug}`),
    enabled: Boolean(slug),
    staleTime: 1000 * 60 * 10,
  })
}
