import type { Problem, Sheet } from "@/lib/types"

/**
 * A representative subset of the catalog (PRD §08). Full LeetCode metadata is
 * fetched live in a later phase; these seed entries drive the foundation UI.
 */
export const seedProblems: Problem[] = [
  { id: "lc-1", lcSlug: "two-sum", lcQuestionId: "1", title: "Two Sum", difficulty: "Easy", primaryPatternSlug: "hashing", topicTags: ["Array", "Hash Table"] },
  { id: "lc-242", lcSlug: "valid-anagram", lcQuestionId: "242", title: "Valid Anagram", difficulty: "Easy", primaryPatternSlug: "hashing", topicTags: ["Hash Table", "String", "Sorting"] },
  { id: "lc-49", lcSlug: "group-anagrams", lcQuestionId: "49", title: "Group Anagrams", difficulty: "Medium", primaryPatternSlug: "hashing", topicTags: ["Hash Table", "String"] },
  { id: "lc-347", lcSlug: "top-k-frequent-elements", lcQuestionId: "347", title: "Top K Frequent Elements", difficulty: "Medium", primaryPatternSlug: "top-k-heap", topicTags: ["Array", "Heap", "Bucket Sort"] },
  { id: "lc-238", lcSlug: "product-of-array-except-self", lcQuestionId: "238", title: "Product of Array Except Self", difficulty: "Medium", primaryPatternSlug: "prefix-sum", topicTags: ["Array", "Prefix Sum"] },
  { id: "lc-125", lcSlug: "valid-palindrome", lcQuestionId: "125", title: "Valid Palindrome", difficulty: "Easy", primaryPatternSlug: "two-pointers", topicTags: ["Two Pointers", "String"] },
  { id: "lc-15", lcSlug: "3sum", lcQuestionId: "15", title: "3Sum", difficulty: "Medium", primaryPatternSlug: "two-pointers", topicTags: ["Array", "Two Pointers", "Sorting"] },
  { id: "lc-11", lcSlug: "container-with-most-water", lcQuestionId: "11", title: "Container With Most Water", difficulty: "Medium", primaryPatternSlug: "two-pointers", topicTags: ["Array", "Two Pointers", "Greedy"] },
  { id: "lc-121", lcSlug: "best-time-to-buy-and-sell-stock", lcQuestionId: "121", title: "Best Time to Buy and Sell Stock", difficulty: "Easy", primaryPatternSlug: "sliding-window", topicTags: ["Array", "DP"] },
  { id: "lc-3", lcSlug: "longest-substring-without-repeating-characters", lcQuestionId: "3", title: "Longest Substring Without Repeating Characters", difficulty: "Medium", primaryPatternSlug: "sliding-window", topicTags: ["Hash Table", "String", "Sliding Window"] },
  { id: "lc-76", lcSlug: "minimum-window-substring", lcQuestionId: "76", title: "Minimum Window Substring", difficulty: "Hard", primaryPatternSlug: "sliding-window", topicTags: ["Hash Table", "String", "Sliding Window"] },
  { id: "lc-20", lcSlug: "valid-parentheses", lcQuestionId: "20", title: "Valid Parentheses", difficulty: "Easy", primaryPatternSlug: "monotonic-stack", topicTags: ["Stack", "String"] },
  { id: "lc-739", lcSlug: "daily-temperatures", lcQuestionId: "739", title: "Daily Temperatures", difficulty: "Medium", primaryPatternSlug: "monotonic-stack", topicTags: ["Stack", "Array", "Monotonic Stack"] },
  { id: "lc-704", lcSlug: "binary-search", lcQuestionId: "704", title: "Binary Search", difficulty: "Easy", primaryPatternSlug: "binary-search", topicTags: ["Array", "Binary Search"] },
  { id: "lc-153", lcSlug: "find-minimum-in-rotated-sorted-array", lcQuestionId: "153", title: "Find Minimum in Rotated Sorted Array", difficulty: "Medium", primaryPatternSlug: "binary-search", topicTags: ["Array", "Binary Search"] },
  { id: "lc-1011", lcSlug: "capacity-to-ship-packages-within-d-days", lcQuestionId: "1011", title: "Capacity To Ship Packages Within D Days", difficulty: "Medium", primaryPatternSlug: "binary-search-on-answer", topicTags: ["Array", "Binary Search"] },
  { id: "lc-206", lcSlug: "reverse-linked-list", lcQuestionId: "206", title: "Reverse Linked List", difficulty: "Easy", primaryPatternSlug: "fast-slow-pointers", topicTags: ["Linked List", "Recursion"] },
  { id: "lc-141", lcSlug: "linked-list-cycle", lcQuestionId: "141", title: "Linked List Cycle", difficulty: "Easy", primaryPatternSlug: "fast-slow-pointers", topicTags: ["Linked List", "Two Pointers"] },
  { id: "lc-200", lcSlug: "number-of-islands", lcQuestionId: "200", title: "Number of Islands", difficulty: "Medium", primaryPatternSlug: "dfs", topicTags: ["Graph", "DFS", "BFS", "Matrix"] },
  { id: "lc-133", lcSlug: "clone-graph", lcQuestionId: "133", title: "Clone Graph", difficulty: "Medium", primaryPatternSlug: "bfs", topicTags: ["Graph", "BFS", "DFS"] },
  { id: "lc-207", lcSlug: "course-schedule", lcQuestionId: "207", title: "Course Schedule", difficulty: "Medium", primaryPatternSlug: "topological-sort", topicTags: ["Graph", "Topological Sort", "DFS"] },
  { id: "lc-684", lcSlug: "redundant-connection", lcQuestionId: "684", title: "Redundant Connection", difficulty: "Medium", primaryPatternSlug: "union-find", topicTags: ["Graph", "Union Find"] },
  { id: "lc-78", lcSlug: "subsets", lcQuestionId: "78", title: "Subsets", difficulty: "Medium", primaryPatternSlug: "backtracking", topicTags: ["Array", "Backtracking", "Bit Manipulation"] },
  { id: "lc-46", lcSlug: "permutations", lcQuestionId: "46", title: "Permutations", difficulty: "Medium", primaryPatternSlug: "backtracking", topicTags: ["Array", "Backtracking"] },
  { id: "lc-70", lcSlug: "climbing-stairs", lcQuestionId: "70", title: "Climbing Stairs", difficulty: "Easy", primaryPatternSlug: "dynamic-programming-1d", topicTags: ["DP", "Math", "Memoization"] },
  { id: "lc-322", lcSlug: "coin-change", lcQuestionId: "322", title: "Coin Change", difficulty: "Medium", primaryPatternSlug: "dynamic-programming-1d", topicTags: ["Array", "DP", "BFS"] },
  { id: "lc-1143", lcSlug: "longest-common-subsequence", lcQuestionId: "1143", title: "Longest Common Subsequence", difficulty: "Medium", primaryPatternSlug: "dynamic-programming-2d", topicTags: ["String", "DP"] },
  { id: "lc-208", lcSlug: "implement-trie-prefix-tree", lcQuestionId: "208", title: "Implement Trie (Prefix Tree)", difficulty: "Medium", primaryPatternSlug: "trie", topicTags: ["Hash Table", "String", "Trie", "Design"] },
  { id: "lc-55", lcSlug: "jump-game", lcQuestionId: "55", title: "Jump Game", difficulty: "Medium", primaryPatternSlug: "greedy", topicTags: ["Array", "DP", "Greedy"] },
  { id: "lc-136", lcSlug: "single-number", lcQuestionId: "136", title: "Single Number", difficulty: "Easy", primaryPatternSlug: "bit-manipulation", topicTags: ["Array", "Bit Manipulation"] },
  { id: "lc-56", lcSlug: "merge-intervals", lcQuestionId: "56", title: "Merge Intervals", difficulty: "Medium", primaryPatternSlug: "merge-intervals", topicTags: ["Array", "Sorting"] },
  { id: "lc-146", lcSlug: "lru-cache", lcQuestionId: "146", title: "LRU Cache", difficulty: "Medium", primaryPatternSlug: "hashing", topicTags: ["Hash Table", "Linked List", "Design"] },
]

const allSlugs = seedProblems.map((problem) => problem.lcSlug)

export const seedSheets: Sheet[] = [
  {
    id: "sheet-neetcode-150",
    name: "NeetCode 150",
    slug: "neetcode-150",
    problemSlugs: allSlugs,
    solvedCount: 18,
  },
  {
    id: "sheet-blind-75",
    name: "Blind 75",
    slug: "blind-75",
    problemSlugs: allSlugs.filter((_, index) => index % 4 !== 0),
    solvedCount: 11,
  },
  {
    id: "sheet-striver-sde",
    name: "Striver SDE Sheet",
    slug: "striver-sde",
    problemSlugs: allSlugs.filter((_, index) => index % 3 !== 0),
    solvedCount: 9,
  },
]

export function getProblemBySlug(slug: string): Problem | undefined {
  return seedProblems.find((problem) => problem.lcSlug === slug)
}

export function getSheetBySlug(slug: string): Sheet | undefined {
  return seedSheets.find((sheet) => sheet.slug === slug)
}
