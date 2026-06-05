/**
 * Company → problem mappings for FAANG targeting.
 *
 * IMPORTANT: this is a CURATED STARTER SET, not a scraped frequency feed. The
 * associations reflect well-known, widely-reported company favourites; the
 * `frequency` (0..100, relative ask-weight) and `recency` buckets are informed
 * estimates, not LeetCode-premium data. Treat them as a sensible default you can
 * correct over time — the schema + composer are the real feature; the numbers
 * are seed values. Problems not listed for a company simply have no signal there
 * (the composer falls back to the normal pattern/difficulty logic).
 */

export type CompanyRecency = "30d" | "3mo" | "6mo" | "1y" | "older"

export interface SeedCompany {
  name: string
  slug: string
}

/** [problemSlug, frequency 0..100, recency] */
type Assoc = [string, number, CompanyRecency]

export const seedCompanies: SeedCompany[] = [
  { name: "Meta", slug: "meta" },
  { name: "Amazon", slug: "amazon" },
  { name: "Google", slug: "google" },
  { name: "Apple", slug: "apple" },
  { name: "Microsoft", slug: "microsoft" },
  { name: "Netflix", slug: "netflix" },
  { name: "Uber", slug: "uber" },
]

/**
 * Per-company associations. Kept hand-curated and readable so it is easy to
 * correct an entry when you learn the real signal from a recent interview.
 */
export const seedCompanyProblems: Record<string, Assoc[]> = {
  meta: [
    ["valid-palindrome", 95, "3mo"],
    ["two-sum", 80, "6mo"],
    ["3sum", 78, "6mo"],
    ["merge-intervals", 82, "3mo"],
    ["minimum-window-substring", 80, "3mo"],
    ["binary-tree-right-side-view", 84, "3mo"],
    ["binary-tree-maximum-path-sum", 76, "6mo"],
    ["lowest-common-ancestor-of-a-binary-search-tree", 70, "6mo"],
    ["valid-parentheses", 72, "6mo"],
    ["product-of-array-except-self", 74, "3mo"],
    ["subarray-sum-equals-k", 70, "6mo"],
    ["clone-graph", 68, "6mo"],
    ["course-schedule", 66, "6mo"],
    ["accounts-merge", 60, "1y"],
    ["kth-largest-element-in-an-array", 70, "3mo"],
    ["top-k-frequent-elements", 72, "3mo"],
    ["merge-k-sorted-lists", 66, "6mo"],
    ["serialize-and-deserialize-binary-tree", 74, "6mo"],
    ["lru-cache", 72, "6mo"],
    ["word-break", 64, "1y"],
    ["longest-substring-without-repeating-characters", 76, "3mo"],
    ["group-anagrams", 62, "6mo"],
    ["pacific-atlantic-water-flow", 58, "1y"],
    ["number-of-islands", 80, "3mo"],
    ["copy-list-with-random-pointer", 60, "1y"],
    ["trapping-rain-water", 64, "6mo"],
  ],
  amazon: [
    ["number-of-islands", 92, "3mo"],
    ["two-sum", 84, "6mo"],
    ["lru-cache", 86, "3mo"],
    ["merge-intervals", 78, "6mo"],
    ["meeting-rooms-ii", 80, "3mo"],
    ["k-closest-points-to-origin", 82, "3mo"],
    ["top-k-frequent-elements", 78, "3mo"],
    ["word-search", 70, "6mo"],
    ["word-search-ii", 66, "6mo"],
    ["reorder-list", 60, "1y"],
    ["copy-list-with-random-pointer", 72, "6mo"],
    ["rotting-oranges", 76, "3mo"],
    ["course-schedule", 70, "6mo"],
    ["course-schedule-ii", 64, "6mo"],
    ["trapping-rain-water", 74, "6mo"],
    ["min-cost-to-connect-all-points", 62, "1y"],
    ["analyze-user-website-visit-pattern", 58, "1y"],
    ["search-in-rotated-sorted-array", 68, "6mo"],
    ["valid-parentheses", 66, "6mo"],
    ["merge-k-sorted-lists", 70, "3mo"],
    ["design-twitter", 56, "1y"],
    ["maximum-subarray", 72, "6mo"],
    ["product-of-array-except-self", 70, "3mo"],
    ["group-anagrams", 64, "6mo"],
    ["3sum", 66, "6mo"],
  ],
  google: [
    ["longest-substring-without-repeating-characters", 80, "3mo"],
    ["merge-intervals", 78, "3mo"],
    ["insert-interval", 70, "6mo"],
    ["word-ladder", 66, "1y"],
    ["alien-dictionary", 72, "6mo"],
    ["number-of-islands", 76, "3mo"],
    ["longest-increasing-path-in-a-matrix", 64, "1y"],
    ["trapping-rain-water", 70, "6mo"],
    ["median-of-two-sorted-arrays", 62, "1y"],
    ["course-schedule", 66, "6mo"],
    ["coin-change", 64, "6mo"],
    ["edit-distance", 60, "1y"],
    ["decode-ways", 62, "6mo"],
    ["maximum-subarray", 68, "6mo"],
    ["subarray-sum-equals-k", 66, "6mo"],
    ["text-justification", 58, "1y"],
    ["min-stack", 60, "6mo"],
    ["lru-cache", 64, "6mo"],
    ["word-search-ii", 62, "1y"],
    ["find-median-from-data-stream", 60, "1y"],
    ["serialize-and-deserialize-binary-tree", 66, "6mo"],
    ["search-in-rotated-sorted-array", 64, "6mo"],
    ["3sum", 62, "6mo"],
    ["swim-in-rising-water", 56, "1y"],
  ],
  apple: [
    ["two-sum", 78, "6mo"],
    ["lru-cache", 74, "6mo"],
    ["merge-intervals", 70, "6mo"],
    ["valid-parentheses", 68, "6mo"],
    ["reverse-linked-list", 66, "6mo"],
    ["maximum-subarray", 70, "6mo"],
    ["best-time-to-buy-and-sell-stock", 72, "3mo"],
    ["climbing-stairs", 60, "1y"],
    ["product-of-array-except-self", 66, "6mo"],
    ["group-anagrams", 60, "1y"],
    ["3sum", 64, "6mo"],
    ["trapping-rain-water", 62, "6mo"],
    ["number-of-islands", 70, "3mo"],
    ["top-k-frequent-elements", 64, "6mo"],
    ["coin-change", 58, "1y"],
    ["min-stack", 62, "6mo"],
    ["merge-two-sorted-lists", 60, "6mo"],
    ["search-in-rotated-sorted-array", 58, "1y"],
  ],
  microsoft: [
    ["reverse-linked-list", 82, "3mo"],
    ["two-sum", 76, "6mo"],
    ["lru-cache", 72, "6mo"],
    ["merge-two-sorted-lists", 68, "6mo"],
    ["valid-parentheses", 66, "6mo"],
    ["number-of-islands", 74, "3mo"],
    ["copy-list-with-random-pointer", 70, "6mo"],
    ["spiral-matrix", 72, "3mo"],
    ["rotate-image", 64, "6mo"],
    ["maximum-subarray", 66, "6mo"],
    ["serialize-and-deserialize-binary-tree", 62, "1y"],
    ["binary-tree-level-order-traversal", 64, "6mo"],
    ["trapping-rain-water", 60, "1y"],
    ["course-schedule", 58, "1y"],
    ["min-stack", 62, "6mo"],
    ["product-of-array-except-self", 64, "6mo"],
    ["search-in-rotated-sorted-array", 60, "6mo"],
    ["word-search", 58, "1y"],
    ["clone-graph", 56, "1y"],
  ],
  netflix: [
    ["lru-cache", 70, "1y"],
    ["merge-intervals", 64, "1y"],
    ["maximum-subarray", 60, "1y"],
    ["top-k-frequent-elements", 62, "1y"],
    ["find-median-from-data-stream", 58, "1y"],
    ["number-of-islands", 60, "1y"],
    ["course-schedule", 56, "1y"],
    ["merge-k-sorted-lists", 58, "1y"],
    ["design-twitter", 54, "older"],
    ["word-break", 52, "older"],
  ],
  uber: [
    ["meeting-rooms-ii", 86, "3mo"],
    ["lru-cache", 78, "3mo"],
    ["merge-intervals", 74, "6mo"],
    ["number-of-islands", 76, "3mo"],
    ["course-schedule", 70, "6mo"],
    ["word-search", 64, "1y"],
    ["trapping-rain-water", 66, "6mo"],
    ["top-k-frequent-elements", 68, "3mo"],
    ["k-closest-points-to-origin", 66, "6mo"],
    ["maximum-subarray", 64, "6mo"],
    ["product-of-array-except-self", 62, "6mo"],
    ["valid-parentheses", 60, "6mo"],
    ["search-in-rotated-sorted-array", 62, "6mo"],
    ["coin-change", 58, "1y"],
    ["find-median-from-data-stream", 60, "1y"],
    ["min-stack", 58, "1y"],
    ["group-anagrams", 56, "1y"],
    ["3sum", 60, "6mo"],
  ],
}
