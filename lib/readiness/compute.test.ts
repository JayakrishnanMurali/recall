import { describe, expect, it } from "vitest"
import {
  computeCalibration,
  computeCompanyReadiness,
  computeCompetencyMastery,
  computeTrackReadiness,
  type CompetencyInput,
  type EvidenceAttempt,
} from "./compute"

/** Build a competency input with sensible defaults so each test states only what
 *  it cares about. */
function competency(overrides: Partial<CompetencyInput> = {}): CompetencyInput {
  return {
    slug: "c",
    minEvidence: 4,
    weight: 1,
    evidence: [],
    cardRetrievabilities: [],
    cardLastGrades: [],
    ...overrides,
  }
}

function evidence(overrides: Partial<EvidenceAttempt> = {}): EvidenceAttempt {
  return {
    exerciseSlug: `ex-${Math.round(overrides.gradeScore ?? 0)}-${overrides.difficulty ?? "x"}`,
    difficulty: "Medium",
    unaided: true,
    hintLevel: null,
    gradeScore: 1,
    ...overrides,
  }
}

describe("computeCompetencyMastery", () => {
  it("is zeroed with no evidence (not yet started, not ready)", () => {
    const m = computeCompetencyMastery(competency())
    expect(m.mastery).toBe(0)
    expect(m.ready).toBe(false)
    expect(m.evidenceCount).toBe(0)
    expect(m.unaidedPercent).toBe(100)
  })

  it("difficulty-weights coverage so Easy farming can't max it out", () => {
    // Four Easy passes (weight 1 each = 4) vs the target 4 → coverage caps at 1,
    // but Hard passes (weight 2) reach full coverage with fewer attempts. Compare
    // partial coverage: 2 Easy (=2) should trail 2 Hard (=4) at the same quality.
    const twoEasy = computeCompetencyMastery(
      competency({
        evidence: [
          evidence({ exerciseSlug: "e1", difficulty: "Easy" }),
          evidence({ exerciseSlug: "e2", difficulty: "Easy" }),
        ],
      }),
    )
    const twoHard = computeCompetencyMastery(
      competency({
        evidence: [
          evidence({ exerciseSlug: "h1", difficulty: "Hard" }),
          evidence({ exerciseSlug: "h2", difficulty: "Hard" }),
        ],
      }),
    )
    expect(twoHard.mastery).toBeGreaterThan(twoEasy.mastery)
  })

  it("drags mastery down when solutions were peeked (struggle penalty)", () => {
    const base = {
      slug: "c",
      minEvidence: 2,
      evidence: [
        evidence({ exerciseSlug: "a" }),
        evidence({ exerciseSlug: "b" }),
      ],
    }
    const clean = computeCompetencyMastery(competency(base))
    const peeked = computeCompetencyMastery(
      competency({
        ...base,
        evidence: [
          evidence({ exerciseSlug: "a", hintLevel: "solution" }),
          evidence({ exerciseSlug: "b" }),
        ],
      }),
    )
    expect(peeked.mastery).toBeLessThan(clean.mastery)
  })

  it("rewards unaided solves over aided ones", () => {
    const common = { slug: "c", minEvidence: 2 }
    const unaided = computeCompetencyMastery(
      competency({
        ...common,
        evidence: [evidence({ exerciseSlug: "a", unaided: true }), evidence({ exerciseSlug: "b", unaided: true })],
      }),
    )
    const aided = computeCompetencyMastery(
      competency({
        ...common,
        evidence: [evidence({ exerciseSlug: "a", unaided: false }), evidence({ exerciseSlug: "b", unaided: false })],
      }),
    )
    expect(unaided.mastery).toBeGreaterThan(aided.mastery)
    expect(unaided.unaidedPercent).toBe(100)
    expect(aided.unaidedPercent).toBe(0)
  })

  it("only marks ready at mastery>=80 AND enough distinct evidence", () => {
    // Strong quality but one short of minEvidence → not ready.
    const oneShort = computeCompetencyMastery(
      competency({
        minEvidence: 3,
        evidence: [
          evidence({ exerciseSlug: "a", difficulty: "Hard" }),
          evidence({ exerciseSlug: "b", difficulty: "Hard" }),
        ],
        cardRetrievabilities: [0.99, 0.99],
      }),
    )
    expect(oneShort.ready).toBe(false)
  })

  it("counts distinct exercises for evidence, not repeated attempts at the same one", () => {
    const m = computeCompetencyMastery(
      competency({
        minEvidence: 3,
        evidence: [
          evidence({ exerciseSlug: "same" }),
          evidence({ exerciseSlug: "same" }),
          evidence({ exerciseSlug: "same" }),
        ],
      }),
    )
    expect(m.evidenceCount).toBe(1)
  })
})

describe("computeTrackReadiness — gap penalty", () => {
  it("a strong sub-area cannot mask a fatal gap (graphs 90 / DP 10 ≠ 50)", () => {
    const score = computeTrackReadiness([
      { mastery: 90, weight: 1, ready: true },
      { mastery: 10, weight: 1, ready: false },
    ])
    const naiveAverage = 50
    expect(score).toBeLessThan(naiveAverage)
  })

  it("rewards broad readiness over a single spike at the same average", () => {
    const spiky = computeTrackReadiness([
      { mastery: 100, weight: 1, ready: true },
      { mastery: 0, weight: 1, ready: false },
    ])
    const even = computeTrackReadiness([
      { mastery: 50, weight: 1, ready: true },
      { mastery: 50, weight: 1, ready: true },
    ])
    expect(even).toBeGreaterThan(spiky)
  })

  it("returns 0 for an empty track", () => {
    expect(computeTrackReadiness([])).toBe(0)
  })

  it("floors the coverage factor so an early track isn't fully zeroed", () => {
    // Nothing ready yet, but real mastery exists — score should stay positive.
    const score = computeTrackReadiness([
      { mastery: 60, weight: 1, ready: false },
      { mastery: 40, weight: 1, ready: false },
    ])
    expect(score).toBeGreaterThan(0)
  })
})

describe("computeCompanyReadiness — hard gates & banding", () => {
  const company = {
    slug: "co",
    weights: { dsa: 0.5, behavioral: 0.5 },
    hardGates: { dsa: 80 },
  }

  it("hard gate CAPS the score when the gated track is below its minimum", () => {
    const r = computeCompanyReadiness(company, { dsa: 50, behavioral: 90 })
    // Naive weighted avg would be 70; the unmet dsa gate caps it at 50.
    expect(r.score).toBe(50)
    expect(r.blocker).toBe("dsa")
    expect(r.band).toBe("out-of-reach")
  })

  it("does not cap when the gate is satisfied", () => {
    const r = computeCompanyReadiness(company, { dsa: 85, behavioral: 95 })
    expect(r.score).toBe(90)
    expect(r.band).toBe("ready")
  })

  it("bands on the 60/80 thresholds", () => {
    expect(
      computeCompanyReadiness({ slug: "c", weights: { dsa: 1 }, hardGates: {} }, { dsa: 79 }).band,
    ).toBe("close")
    expect(
      computeCompanyReadiness({ slug: "c", weights: { dsa: 1 }, hardGates: {} }, { dsa: 59 }).band,
    ).toBe("out-of-reach")
    expect(
      computeCompanyReadiness({ slug: "c", weights: { dsa: 1 }, hardGates: {} }, { dsa: 80 }).band,
    ).toBe("ready")
  })

  it("names the highest-leverage blocker when no gate is breached", () => {
    // Both below 80; behavioral is further from the bar and weighted higher.
    const r = computeCompanyReadiness(
      { slug: "c", weights: { dsa: 0.3, behavioral: 0.7 }, hardGates: {} },
      { dsa: 70, behavioral: 40 },
    )
    expect(r.blocker).toBe("behavioral")
  })
})

describe("computeCalibration — overconfidence detection", () => {
  it("is null with no predictions", () => {
    expect(computeCalibration([])).toBeNull()
  })

  it("flags overconfidence: predicted pass but actually failed", () => {
    const c = computeCalibration([
      { predicted: true, actual: false },
      { predicted: true, actual: false },
      { predicted: true, actual: true },
      { predicted: true, actual: true },
    ])
    expect(c?.overconfidenceRate).toBe(50)
    expect(c?.sampleSize).toBe(4)
  })

  it("flags underconfidence: predicted fail but actually passed", () => {
    const c = computeCalibration([
      { predicted: false, actual: true },
      { predicted: false, actual: false },
    ])
    expect(c?.underconfidenceRate).toBe(50)
    expect(c?.overconfidenceRate).toBe(0)
  })

  it("is perfectly calibrated when predictions match outcomes", () => {
    const c = computeCalibration([
      { predicted: true, actual: true },
      { predicted: false, actual: false },
    ])
    expect(c?.overconfidenceRate).toBe(0)
    expect(c?.underconfidenceRate).toBe(0)
  })
})
