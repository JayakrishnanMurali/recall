import { describe, expect, it } from "vitest"
import { formatInterval, previewIntervals, reviewCard } from "./scheduler"

const NOW = new Date("2026-06-07T00:00:00.000Z")

describe("reviewCard", () => {
  it("schedules a brand-new card forward and returns a persistable FSRS state", () => {
    const result = reviewCard(null, "Good", 0.9, NOW)
    expect(new Date(result.dueAt).getTime()).toBeGreaterThan(NOW.getTime())
    expect(result.intervalDays).toBeGreaterThanOrEqual(0)
    // The returned card must carry the FSRS fields we persist as fsrs_state.
    expect(result.card).toHaveProperty("due")
    expect(result.card).toHaveProperty("stability")
    expect(result.card).toHaveProperty("difficulty")
  })

  it("treats an empty-object state (seeded cards) as brand new without throwing", () => {
    expect(() => reviewCard({}, "Good", 0.9, NOW)).not.toThrow()
  })

  it("orders intervals Again < Hard < Good < Easy on a fresh card", () => {
    const again = reviewCard(null, "Again", 0.9, NOW)
    const hard = reviewCard(null, "Hard", 0.9, NOW)
    const good = reviewCard(null, "Good", 0.9, NOW)
    const easy = reviewCard(null, "Easy", 0.9, NOW)
    const due = (r: ReturnType<typeof reviewCard>) => new Date(r.dueAt).getTime()
    expect(due(again)).toBeLessThan(due(hard))
    expect(due(hard)).toBeLessThanOrEqual(due(good))
    expect(due(good)).toBeLessThan(due(easy))
  })

  it("a higher target retention yields a shorter (more frequent) interval", () => {
    const lowRetention = reviewCard(null, "Good", 0.8, NOW)
    const highRetention = reviewCard(null, "Good", 0.97, NOW)
    expect(highRetention.intervalDays).toBeLessThanOrEqual(lowRetention.intervalDays)
  })
})

describe("previewIntervals", () => {
  it("returns a human label for every grade", () => {
    const preview = previewIntervals(null, 0.9, NOW)
    expect(Object.keys(preview).sort()).toEqual(["Again", "Easy", "Good", "Hard"])
    for (const label of Object.values(preview)) {
      expect(label).toMatch(/^\d/) // starts with a number, e.g. "1d", "10m"
    }
  })
})

describe("formatInterval", () => {
  it("maps day counts to readable text", () => {
    expect(formatInterval(0)).toBe("later today")
    expect(formatInterval(1)).toBe("tomorrow")
    expect(formatInterval(5)).toBe("in 5 days")
    expect(formatInterval(60)).toBe("in 2 months")
    expect(formatInterval(800)).toMatch(/years$/)
  })
})
