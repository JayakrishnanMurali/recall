/**
 * Authoring shapes for the v3 seed (PRD v3 §06/§12). The seed is a nested tree
 * — tracks own modules and competencies; competencies own a lesson, knowledge
 * units (FSRS cards), exercises, and (behavioral) stories. `scripts/seed.ts`
 * walks this tree and upserts on natural keys. All content is hand-authored, no
 * AI generation (PRD §04).
 */
import type {
  Difficulty,
  ExerciseKind,
  PlanPhase,
  TrackKind,
  UnitType,
} from "@/lib/types"

export interface SeedUnit {
  type: UnitType
  front: string
  back: string
}

export interface SeedExercise {
  kind: ExerciseKind
  slug: string
  title: string
  difficulty?: Difficulty
  promptMarkdown?: string
  constraintsMarkdown?: string
  refLcSlug?: string
  topicTags?: string[]
  estimateMinutes?: number
}

export interface SeedStory {
  title: string
  themes: string[]
  situation?: string
  task?: string
  action?: string
  result?: string
}

export interface SeedCompetency {
  slug: string
  name: string
  moduleSlug?: string
  description?: string
  minEvidence?: number
  weight?: number
  lesson?: {
    bodyMarkdown: string
    templateCode?: string
    pitfallsMarkdown?: string
  }
  units?: SeedUnit[]
  exercises?: SeedExercise[]
  stories?: SeedStory[]
}

export interface SeedModule {
  slug: string
  name: string
  phase: PlanPhase
}

export interface SeedTrack {
  slug: string
  name: string
  kind: TrackKind
  blurb: string
  modules: SeedModule[]
  competencies: SeedCompetency[]
}
