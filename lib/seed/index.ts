/**
 * Seed barrel — assembles the eleven-track competency tree (PRD v3 §05). DSA is
 * built from the v2 authored catalog; the rest are authored here. `scripts/seed.ts`
 * walks `seedTracks` and upserts on natural keys.
 */
import type { SeedTrack } from "./shape"
import { dsaTrack } from "./content/dsa"
import {
  jsInternalsTrack,
  reactInternalsTrack,
  browserInternalsTrack,
  perfTrack,
} from "./content/frontend"
import { feSystemDesignTrack, generalSystemDesignTrack } from "./content/design"
import { behavioralTrack } from "./content/behavioral"
import { resumeTrack, networkingTrack, mockInterviewsTrack } from "./content/signal"

/** Ordered for the left rail / tracks board (PRD §05). */
export const seedTracks: SeedTrack[] = [
  dsaTrack,
  jsInternalsTrack,
  reactInternalsTrack,
  browserInternalsTrack,
  perfTrack,
  feSystemDesignTrack,
  generalSystemDesignTrack,
  behavioralTrack,
  resumeTrack,
  networkingTrack,
  mockInterviewsTrack,
]

export { seedCompanies } from "./companies"
export type { SeedTrack } from "./shape"
