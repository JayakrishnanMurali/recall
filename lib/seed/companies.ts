/**
 * Target companies with loop definitions + competency/track weight vectors +
 * hard gates (PRD v3 §07). Weights are the §07 High/Med/Low matrix mapped to
 * numbers; hard gates CAP company readiness when an essential track is below
 * threshold (e.g. you can't be "Google-ready" with DSA below the bar). These
 * are sensible defaults, user-editable later. Keyed by TRACK slug.
 */
import type { CompanyRound } from "@/lib/types"

export interface SeedCompany {
  name: string
  slug: string
  loop: CompanyRound[]
  weights: Record<string, number>
  hardGates: Record<string, number>
  isTarget: boolean
}

// §07 matrix → numeric weight.
const HIGH = 1.0
const MED_HIGH = 0.8
const MED = 0.6
const LOW_MED = 0.45
const LOW = 0.3

/** Spread the "FE Depth (React/Browser/Perf)" column across the depth tracks. */
function feDepth(weight: number): Record<string, number> {
  return {
    "react-internals": weight,
    "browser-internals": weight,
    "frontend-performance": weight,
    "javascript-internals": weight,
  }
}

const codingDsa: CompanyRound[] = [
  { name: "Phone screen", type: "phone-screen" },
  { name: "Coding 1", type: "coding" },
  { name: "Coding 2", type: "coding" },
]

export const seedCompanies: SeedCompany[] = [
  {
    name: "Google",
    slug: "google",
    loop: [...codingDsa, { name: "System Design", type: "sys-design" }, { name: "Googleyness", type: "values" }],
    weights: { dsa: HIGH, "general-system-design": HIGH, "frontend-system-design": LOW, ...feDepth(LOW_MED), behavioral: MED },
    hardGates: { dsa: 70 },
    isTarget: true,
  },
  {
    name: "Meta",
    slug: "meta",
    loop: [...codingDsa, { name: "FE System Design", type: "fe-design" }, { name: "Behavioral", type: "behavioral" }],
    weights: { dsa: HIGH, "general-system-design": MED, "frontend-system-design": HIGH, ...feDepth(MED), behavioral: MED },
    hardGates: { dsa: 65 },
    isTarget: true,
  },
  {
    name: "Uber",
    slug: "uber",
    loop: [...codingDsa, { name: "System Design", type: "sys-design" }, { name: "Behavioral", type: "behavioral" }],
    weights: { dsa: HIGH, "general-system-design": HIGH, "frontend-system-design": MED, ...feDepth(MED), behavioral: MED },
    hardGates: { dsa: 65 },
    isTarget: true,
  },
  {
    name: "Databricks",
    slug: "databricks",
    loop: [...codingDsa, { name: "System Design", type: "sys-design" }, { name: "Behavioral", type: "behavioral" }],
    weights: { dsa: HIGH, "general-system-design": HIGH, "frontend-system-design": LOW, ...feDepth(MED), behavioral: MED },
    hardGates: { dsa: 70 },
    isTarget: true,
  },
  {
    name: "Stripe",
    slug: "stripe",
    loop: [{ name: "Phone screen", type: "phone-screen" }, { name: "Integration build", type: "machine-coding" }, { name: "System Design", type: "sys-design" }, { name: "Behavioral", type: "behavioral" }],
    weights: { dsa: MED, "general-system-design": MED, "frontend-system-design": HIGH, ...feDepth(MED), behavioral: MED_HIGH },
    hardGates: { "frontend-system-design": 60 },
    isTarget: true,
  },
  {
    name: "Atlassian",
    slug: "atlassian",
    loop: [...codingDsa, { name: "System Design", type: "sys-design" }, { name: "Values", type: "values" }],
    weights: { dsa: MED, "general-system-design": HIGH, "frontend-system-design": MED, ...feDepth(MED), behavioral: HIGH },
    hardGates: { behavioral: 80 },
    isTarget: true,
  },
  {
    name: "Microsoft",
    slug: "microsoft",
    loop: [...codingDsa, { name: "System Design", type: "sys-design" }, { name: "Hiring Manager", type: "hiring-manager" }],
    weights: { dsa: MED_HIGH, "general-system-design": MED, "frontend-system-design": MED, ...feDepth(MED), behavioral: MED },
    hardGates: {},
    isTarget: true,
  },
  {
    name: "LinkedIn",
    slug: "linkedin",
    loop: [...codingDsa, { name: "System Design", type: "sys-design" }, { name: "Behavioral", type: "behavioral" }],
    weights: { dsa: HIGH, "general-system-design": HIGH, "frontend-system-design": MED, ...feDepth(MED), behavioral: MED },
    hardGates: { dsa: 65 },
    isTarget: true,
  },
  {
    name: "Adobe",
    slug: "adobe",
    loop: [...codingDsa, { name: "FE Deep Dive", type: "fe-design" }, { name: "Behavioral", type: "behavioral" }],
    weights: { dsa: MED, "general-system-design": MED, "frontend-system-design": MED, ...feDepth(HIGH), behavioral: MED },
    hardGates: {},
    isTarget: true,
  },
  {
    name: "Razorpay",
    slug: "razorpay",
    loop: [{ name: "Machine coding", type: "machine-coding" }, { name: "Coding", type: "coding" }, { name: "FE System Design", type: "fe-design" }, { name: "Behavioral", type: "behavioral" }],
    weights: { dsa: HIGH, "general-system-design": HIGH, "frontend-system-design": HIGH, ...feDepth(HIGH), behavioral: MED },
    hardGates: { "frontend-system-design": 70 },
    isTarget: true,
  },
  {
    name: "PhonePe",
    slug: "phonepe",
    loop: [{ name: "Machine coding", type: "machine-coding" }, { name: "Coding", type: "coding" }, { name: "FE System Design", type: "fe-design" }, { name: "Behavioral", type: "behavioral" }],
    weights: { dsa: HIGH, "general-system-design": HIGH, "frontend-system-design": HIGH, ...feDepth(HIGH), behavioral: MED },
    hardGates: { "frontend-system-design": 70 },
    isTarget: true,
  },
]
