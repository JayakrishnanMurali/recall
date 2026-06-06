/**
 * Focused checks for the pure readiness math (PRD v3 §07). No test framework —
 * run with: node_modules/.bin/tsx scripts/check-readiness.ts
 * Guards the two correctness traps called out in the plan: the track gap penalty
 * and the company hard-gate cap.
 */
import {
  computeCompanyReadiness,
  computeCompetencyMastery,
  computeTrackReadiness,
} from "../lib/readiness/compute"

let failures = 0
function check(label: string, cond: boolean, detail?: unknown) {
  if (cond) {
    console.log(`  ✓ ${label}`)
  } else {
    failures += 1
    console.error(`  ✗ ${label}`, detail ?? "")
  }
}

console.log("competency mastery")
const noEvidence = computeCompetencyMastery({
  slug: "x",
  minEvidence: 4,
  weight: 1,
  evidence: [],
  cardRetrievabilities: [],
  cardLastGrades: [],
})
check("no evidence → mastery 0, not ready", noEvidence.mastery === 0 && !noEvidence.ready, noEvidence)

const cleanSolves = computeCompetencyMastery({
  slug: "x",
  minEvidence: 4,
  weight: 1,
  evidence: [
    { exerciseSlug: "a", difficulty: "Medium", unaided: true, gradeScore: 1 },
    { exerciseSlug: "b", difficulty: "Hard", unaided: true, gradeScore: 1 },
    { exerciseSlug: "c", difficulty: "Medium", unaided: true, gradeScore: 1 },
  ],
  cardRetrievabilities: [0.95, 0.92, 0.9],
  cardLastGrades: [3, 3, 4],
})
check("strong unaided solves with high retention → high mastery", cleanSolves.mastery >= 80, cleanSolves)

const peeked = computeCompetencyMastery({
  slug: "x",
  minEvidence: 4,
  weight: 1,
  evidence: [
    { exerciseSlug: "a", difficulty: "Medium", unaided: false, hintLevel: "solution", gradeScore: 1 },
    { exerciseSlug: "b", difficulty: "Medium", unaided: false, hintLevel: "solution", gradeScore: 1 },
  ],
  cardRetrievabilities: [0.9],
  cardLastGrades: [3],
})
check("peeked + aided solves → meaningfully lower mastery", peeked.mastery < cleanSolves.mastery, peeked)

console.log("track readiness — gap penalty")
const balanced = computeTrackReadiness([
  { mastery: 88, weight: 1, ready: true },
  { mastery: 85, weight: 1, ready: true },
])
const lopsided = computeTrackReadiness([
  { mastery: 90, weight: 1, ready: true },
  { mastery: 10, weight: 1, ready: false },
])
check("graphs-90 / DP-10 must NOT read as a healthy ~50", lopsided < 45, { lopsided })
check("balanced strong track reads high", balanced >= 80, { balanced })
check("lopsided is well below balanced", lopsided < balanced - 30, { lopsided, balanced })

console.log("company readiness — hard-gate cap")
const trackScores = { dsa: 40, "general-system-design": 85, behavioral: 80 }
const google = computeCompanyReadiness(
  { slug: "google", weights: { dsa: 1, "general-system-design": 1, behavioral: 0.6 }, hardGates: { dsa: 70 } },
  trackScores,
)
check("DSA below gate caps company score at the DSA score (not the weighted avg)", google.score <= 40, google)
check("blocker names the gated track", google.blocker === "dsa", google)
check("band is out-of-reach", google.band === "out-of-reach", google)

const ungated = computeCompanyReadiness(
  { slug: "adobe", weights: { dsa: 0.6, "general-system-design": 0.6, behavioral: 0.6 }, hardGates: {} },
  { dsa: 82, "general-system-design": 84, behavioral: 81 },
)
check("no gate, all strong → ready band", ungated.band === "ready" && ungated.blocker === null, ungated)

if (failures > 0) {
  console.error(`\n${failures} check(s) failed`)
  process.exit(1)
}
console.log("\n✓ all readiness checks passed")
