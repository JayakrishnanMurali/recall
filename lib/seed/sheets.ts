import type { Difficulty } from "@/lib/types"
import type { Problem, Sheet } from "./legacy"

/**
 * The full NeetCode 150 catalog, each problem mapped to its primary pattern.
 * Tuple form keeps it readable: [slug, frontendId, title, difficulty, patternSlug, tags].
 * (Internal LC question ids are fetched live at solve time; the id here is the
 * display/frontend number.)
 */
type Row = [string, string, string, Difficulty, string, string[]]

const NEETCODE_150: Row[] = [
  // Arrays & Hashing
  ["contains-duplicate", "217", "Contains Duplicate", "Easy", "hashing", ["Array", "Hash Table"]],
  ["valid-anagram", "242", "Valid Anagram", "Easy", "hashing", ["Hash Table", "String"]],
  ["two-sum", "1", "Two Sum", "Easy", "hashing", ["Array", "Hash Table"]],
  ["group-anagrams", "49", "Group Anagrams", "Medium", "hashing", ["Hash Table", "String"]],
  ["top-k-frequent-elements", "347", "Top K Frequent Elements", "Medium", "top-k-heap", ["Array", "Heap"]],
  ["encode-and-decode-strings", "271", "Encode and Decode Strings", "Medium", "hashing", ["String", "Design"]],
  ["product-of-array-except-self", "238", "Product of Array Except Self", "Medium", "prefix-sum", ["Array", "Prefix Sum"]],
  ["valid-sudoku", "36", "Valid Sudoku", "Medium", "hashing", ["Array", "Hash Table", "Matrix"]],
  ["longest-consecutive-sequence", "128", "Longest Consecutive Sequence", "Medium", "hashing", ["Array", "Hash Table", "Union Find"]],

  // Two Pointers
  ["valid-palindrome", "125", "Valid Palindrome", "Easy", "two-pointers", ["Two Pointers", "String"]],
  ["two-sum-ii-input-array-is-sorted", "167", "Two Sum II", "Medium", "two-pointers", ["Array", "Two Pointers"]],
  ["3sum", "15", "3Sum", "Medium", "two-pointers", ["Array", "Two Pointers", "Sorting"]],
  ["container-with-most-water", "11", "Container With Most Water", "Medium", "two-pointers", ["Array", "Two Pointers", "Greedy"]],
  ["trapping-rain-water", "42", "Trapping Rain Water", "Hard", "two-pointers", ["Array", "Two Pointers", "DP"]],

  // Sliding Window
  ["best-time-to-buy-and-sell-stock", "121", "Best Time to Buy and Sell Stock", "Easy", "sliding-window", ["Array", "DP"]],
  ["longest-substring-without-repeating-characters", "3", "Longest Substring Without Repeating Characters", "Medium", "sliding-window", ["Hash Table", "String", "Sliding Window"]],
  ["longest-repeating-character-replacement", "424", "Longest Repeating Character Replacement", "Medium", "sliding-window", ["Hash Table", "String", "Sliding Window"]],
  ["permutation-in-string", "567", "Permutation in String", "Medium", "sliding-window", ["Hash Table", "Sliding Window"]],
  ["minimum-window-substring", "76", "Minimum Window Substring", "Hard", "sliding-window", ["Hash Table", "String", "Sliding Window"]],
  ["sliding-window-maximum", "239", "Sliding Window Maximum", "Hard", "sliding-window", ["Array", "Queue", "Sliding Window"]],

  // Stack
  ["valid-parentheses", "20", "Valid Parentheses", "Easy", "stack", ["Stack", "String"]],
  ["min-stack", "155", "Min Stack", "Medium", "stack", ["Stack", "Design"]],
  ["evaluate-reverse-polish-notation", "150", "Evaluate Reverse Polish Notation", "Medium", "stack", ["Array", "Math", "Stack"]],
  ["generate-parentheses", "22", "Generate Parentheses", "Medium", "backtracking", ["String", "Backtracking"]],
  ["daily-temperatures", "739", "Daily Temperatures", "Medium", "monotonic-stack", ["Array", "Stack", "Monotonic Stack"]],
  ["car-fleet", "853", "Car Fleet", "Medium", "monotonic-stack", ["Array", "Stack", "Sorting"]],
  ["largest-rectangle-in-histogram", "84", "Largest Rectangle in Histogram", "Hard", "monotonic-stack", ["Array", "Stack", "Monotonic Stack"]],

  // Binary Search
  ["binary-search", "704", "Binary Search", "Easy", "binary-search", ["Array", "Binary Search"]],
  ["search-a-2d-matrix", "74", "Search a 2D Matrix", "Medium", "binary-search", ["Array", "Binary Search", "Matrix"]],
  ["koko-eating-bananas", "875", "Koko Eating Bananas", "Medium", "binary-search-on-answer", ["Array", "Binary Search"]],
  ["find-minimum-in-rotated-sorted-array", "153", "Find Minimum in Rotated Sorted Array", "Medium", "binary-search", ["Array", "Binary Search"]],
  ["search-in-rotated-sorted-array", "33", "Search in Rotated Sorted Array", "Medium", "binary-search", ["Array", "Binary Search"]],
  ["time-based-key-value-store", "981", "Time Based Key-Value Store", "Medium", "binary-search", ["Hash Table", "Binary Search", "Design"]],
  ["median-of-two-sorted-arrays", "4", "Median of Two Sorted Arrays", "Hard", "binary-search", ["Array", "Binary Search", "Divide and Conquer"]],

  // Linked List
  ["reverse-linked-list", "206", "Reverse Linked List", "Easy", "linked-list", ["Linked List", "Recursion"]],
  ["merge-two-sorted-lists", "21", "Merge Two Sorted Lists", "Easy", "linked-list", ["Linked List", "Recursion"]],
  ["reorder-list", "143", "Reorder List", "Medium", "linked-list", ["Linked List", "Two Pointers"]],
  ["remove-nth-node-from-end-of-list", "19", "Remove Nth Node From End of List", "Medium", "linked-list", ["Linked List", "Two Pointers"]],
  ["copy-list-with-random-pointer", "138", "Copy List with Random Pointer", "Medium", "linked-list", ["Hash Table", "Linked List"]],
  ["add-two-numbers", "2", "Add Two Numbers", "Medium", "linked-list", ["Linked List", "Math"]],
  ["linked-list-cycle", "141", "Linked List Cycle", "Easy", "fast-slow-pointers", ["Linked List", "Two Pointers"]],
  ["find-the-duplicate-number", "287", "Find the Duplicate Number", "Medium", "fast-slow-pointers", ["Array", "Two Pointers"]],
  ["lru-cache", "146", "LRU Cache", "Medium", "linked-list", ["Hash Table", "Linked List", "Design"]],
  ["merge-k-sorted-lists", "23", "Merge k Sorted Lists", "Hard", "heap", ["Linked List", "Heap", "Divide and Conquer"]],
  ["reverse-nodes-in-k-group", "25", "Reverse Nodes in k-Group", "Hard", "linked-list", ["Linked List", "Recursion"]],

  // Trees
  ["invert-binary-tree", "226", "Invert Binary Tree", "Easy", "binary-tree", ["Tree", "DFS", "BFS"]],
  ["maximum-depth-of-binary-tree", "104", "Maximum Depth of Binary Tree", "Easy", "binary-tree", ["Tree", "DFS"]],
  ["diameter-of-binary-tree", "543", "Diameter of Binary Tree", "Easy", "binary-tree", ["Tree", "DFS"]],
  ["balanced-binary-tree", "110", "Balanced Binary Tree", "Easy", "binary-tree", ["Tree", "DFS"]],
  ["same-tree", "100", "Same Tree", "Easy", "binary-tree", ["Tree", "DFS"]],
  ["subtree-of-another-tree", "572", "Subtree of Another Tree", "Easy", "binary-tree", ["Tree", "DFS"]],
  ["lowest-common-ancestor-of-a-binary-search-tree", "235", "Lowest Common Ancestor of a BST", "Medium", "binary-tree", ["Tree", "BST"]],
  ["binary-tree-level-order-traversal", "102", "Binary Tree Level Order Traversal", "Medium", "bfs", ["Tree", "BFS"]],
  ["binary-tree-right-side-view", "199", "Binary Tree Right Side View", "Medium", "bfs", ["Tree", "BFS", "DFS"]],
  ["count-good-nodes-in-binary-tree", "1448", "Count Good Nodes in Binary Tree", "Medium", "binary-tree", ["Tree", "DFS"]],
  ["validate-binary-search-tree", "98", "Validate Binary Search Tree", "Medium", "binary-tree", ["Tree", "BST", "DFS"]],
  ["kth-smallest-element-in-a-bst", "230", "Kth Smallest Element in a BST", "Medium", "binary-tree", ["Tree", "BST", "DFS"]],
  ["construct-binary-tree-from-preorder-and-inorder-traversal", "105", "Construct Tree from Preorder and Inorder", "Medium", "binary-tree", ["Tree", "Divide and Conquer"]],
  ["binary-tree-maximum-path-sum", "124", "Binary Tree Maximum Path Sum", "Hard", "binary-tree", ["Tree", "DFS", "DP"]],
  ["serialize-and-deserialize-binary-tree", "297", "Serialize and Deserialize Binary Tree", "Hard", "binary-tree", ["Tree", "Design", "DFS"]],

  // Tries
  ["implement-trie-prefix-tree", "208", "Implement Trie (Prefix Tree)", "Medium", "trie", ["Hash Table", "String", "Trie", "Design"]],
  ["design-add-and-search-words-data-structure", "211", "Design Add and Search Words", "Medium", "trie", ["String", "DFS", "Trie", "Design"]],
  ["word-search-ii", "212", "Word Search II", "Hard", "trie", ["Array", "Trie", "Backtracking", "Matrix"]],

  // Heap / Priority Queue
  ["kth-largest-element-in-a-stream", "703", "Kth Largest Element in a Stream", "Easy", "top-k-heap", ["Heap", "Design"]],
  ["last-stone-weight", "1046", "Last Stone Weight", "Easy", "heap", ["Array", "Heap"]],
  ["k-closest-points-to-origin", "973", "K Closest Points to Origin", "Medium", "top-k-heap", ["Array", "Heap", "Sorting"]],
  ["kth-largest-element-in-an-array", "215", "Kth Largest Element in an Array", "Medium", "top-k-heap", ["Array", "Heap", "Quickselect"]],
  ["task-scheduler", "621", "Task Scheduler", "Medium", "heap", ["Array", "Heap", "Greedy"]],
  ["design-twitter", "355", "Design Twitter", "Medium", "heap", ["Hash Table", "Heap", "Design"]],
  ["find-median-from-data-stream", "295", "Find Median from Data Stream", "Hard", "heap", ["Heap", "Design", "Two Heaps"]],

  // Backtracking
  ["subsets", "78", "Subsets", "Medium", "backtracking", ["Array", "Backtracking"]],
  ["combination-sum", "39", "Combination Sum", "Medium", "backtracking", ["Array", "Backtracking"]],
  ["permutations", "46", "Permutations", "Medium", "backtracking", ["Array", "Backtracking"]],
  ["subsets-ii", "90", "Subsets II", "Medium", "backtracking", ["Array", "Backtracking"]],
  ["combination-sum-ii", "40", "Combination Sum II", "Medium", "backtracking", ["Array", "Backtracking"]],
  ["word-search", "79", "Word Search", "Medium", "backtracking", ["Array", "Backtracking", "Matrix"]],
  ["palindrome-partitioning", "131", "Palindrome Partitioning", "Medium", "backtracking", ["String", "Backtracking", "DP"]],
  ["letter-combinations-of-a-phone-number", "17", "Letter Combinations of a Phone Number", "Medium", "backtracking", ["String", "Backtracking"]],
  ["n-queens", "51", "N-Queens", "Hard", "backtracking", ["Array", "Backtracking"]],

  // Graphs
  ["number-of-islands", "200", "Number of Islands", "Medium", "dfs", ["Graph", "DFS", "BFS", "Matrix"]],
  ["max-area-of-island", "695", "Max Area of Island", "Medium", "dfs", ["Graph", "DFS", "BFS", "Matrix"]],
  ["clone-graph", "133", "Clone Graph", "Medium", "bfs", ["Graph", "BFS", "DFS"]],
  ["walls-and-gates", "286", "Walls and Gates", "Medium", "bfs", ["Graph", "BFS", "Matrix"]],
  ["rotting-oranges", "994", "Rotting Oranges", "Medium", "bfs", ["Graph", "BFS", "Matrix"]],
  ["pacific-atlantic-water-flow", "417", "Pacific Atlantic Water Flow", "Medium", "dfs", ["Graph", "DFS", "BFS", "Matrix"]],
  ["surrounded-regions", "130", "Surrounded Regions", "Medium", "dfs", ["Graph", "DFS", "BFS", "Matrix"]],
  ["course-schedule", "207", "Course Schedule", "Medium", "topological-sort", ["Graph", "Topological Sort", "DFS"]],
  ["course-schedule-ii", "210", "Course Schedule II", "Medium", "topological-sort", ["Graph", "Topological Sort", "DFS"]],
  ["graph-valid-tree", "261", "Graph Valid Tree", "Medium", "union-find", ["Graph", "Union Find", "DFS"]],
  ["number-of-connected-components-in-an-undirected-graph", "323", "Number of Connected Components", "Medium", "union-find", ["Graph", "Union Find", "DFS"]],
  ["redundant-connection", "684", "Redundant Connection", "Medium", "union-find", ["Graph", "Union Find"]],
  ["word-ladder", "127", "Word Ladder", "Hard", "bfs", ["Hash Table", "String", "BFS"]],

  // Advanced Graphs
  ["reconstruct-itinerary", "332", "Reconstruct Itinerary", "Hard", "advanced-graphs", ["Graph", "DFS", "Eulerian"]],
  ["min-cost-to-connect-all-points", "1584", "Min Cost to Connect All Points", "Medium", "advanced-graphs", ["Graph", "MST", "Union Find"]],
  ["network-delay-time", "743", "Network Delay Time", "Medium", "advanced-graphs", ["Graph", "Dijkstra", "Heap"]],
  ["swim-in-rising-water", "778", "Swim in Rising Water", "Hard", "advanced-graphs", ["Graph", "Binary Search", "Heap"]],
  ["alien-dictionary", "269", "Alien Dictionary", "Hard", "topological-sort", ["Graph", "Topological Sort"]],
  ["cheapest-flights-within-k-stops", "787", "Cheapest Flights Within K Stops", "Medium", "advanced-graphs", ["Graph", "Dijkstra", "Bellman-Ford"]],

  // 1-D DP
  ["climbing-stairs", "70", "Climbing Stairs", "Easy", "dynamic-programming-1d", ["DP", "Math", "Memoization"]],
  ["min-cost-climbing-stairs", "746", "Min Cost Climbing Stairs", "Easy", "dynamic-programming-1d", ["Array", "DP"]],
  ["house-robber", "198", "House Robber", "Medium", "dynamic-programming-1d", ["Array", "DP"]],
  ["house-robber-ii", "213", "House Robber II", "Medium", "dynamic-programming-1d", ["Array", "DP"]],
  ["longest-palindromic-substring", "5", "Longest Palindromic Substring", "Medium", "dynamic-programming-1d", ["String", "DP"]],
  ["palindromic-substrings", "647", "Palindromic Substrings", "Medium", "dynamic-programming-1d", ["String", "DP"]],
  ["decode-ways", "91", "Decode Ways", "Medium", "dynamic-programming-1d", ["String", "DP"]],
  ["coin-change", "322", "Coin Change", "Medium", "dynamic-programming-1d", ["Array", "DP", "BFS"]],
  ["maximum-product-subarray", "152", "Maximum Product Subarray", "Medium", "dynamic-programming-1d", ["Array", "DP"]],
  ["word-break", "139", "Word Break", "Medium", "dynamic-programming-1d", ["Hash Table", "String", "DP"]],
  ["longest-increasing-subsequence", "300", "Longest Increasing Subsequence", "Medium", "dynamic-programming-1d", ["Array", "DP", "Binary Search"]],
  ["partition-equal-subset-sum", "416", "Partition Equal Subset Sum", "Medium", "dynamic-programming-1d", ["Array", "DP"]],

  // 2-D DP
  ["unique-paths", "62", "Unique Paths", "Medium", "dynamic-programming-2d", ["Math", "DP", "Combinatorics"]],
  ["longest-common-subsequence", "1143", "Longest Common Subsequence", "Medium", "dynamic-programming-2d", ["String", "DP"]],
  ["best-time-to-buy-and-sell-stock-with-cooldown", "309", "Best Time to Buy/Sell Stock with Cooldown", "Medium", "dynamic-programming-2d", ["Array", "DP"]],
  ["coin-change-ii", "518", "Coin Change II", "Medium", "dynamic-programming-2d", ["Array", "DP"]],
  ["target-sum", "494", "Target Sum", "Medium", "dynamic-programming-2d", ["Array", "DP", "Backtracking"]],
  ["interleaving-string", "97", "Interleaving String", "Medium", "dynamic-programming-2d", ["String", "DP"]],
  ["longest-increasing-path-in-a-matrix", "329", "Longest Increasing Path in a Matrix", "Hard", "dynamic-programming-2d", ["DP", "DFS", "Matrix"]],
  ["distinct-subsequences", "115", "Distinct Subsequences", "Hard", "dynamic-programming-2d", ["String", "DP"]],
  ["edit-distance", "72", "Edit Distance", "Medium", "dynamic-programming-2d", ["String", "DP"]],
  ["burst-balloons", "312", "Burst Balloons", "Hard", "dynamic-programming-2d", ["Array", "DP", "Interval DP"]],
  ["regular-expression-matching", "10", "Regular Expression Matching", "Hard", "dynamic-programming-2d", ["String", "DP", "Recursion"]],

  // Greedy
  ["maximum-subarray", "53", "Maximum Subarray", "Medium", "greedy", ["Array", "DP", "Greedy"]],
  ["jump-game", "55", "Jump Game", "Medium", "greedy", ["Array", "DP", "Greedy"]],
  ["jump-game-ii", "45", "Jump Game II", "Medium", "greedy", ["Array", "DP", "Greedy"]],
  ["gas-station", "134", "Gas Station", "Medium", "greedy", ["Array", "Greedy"]],
  ["hand-of-straights", "846", "Hand of Straights", "Medium", "greedy", ["Array", "Hash Table", "Greedy"]],
  ["merge-triplets-to-form-target-triplet", "1899", "Merge Triplets to Form Target Triplet", "Medium", "greedy", ["Array", "Greedy"]],
  ["partition-labels", "763", "Partition Labels", "Medium", "greedy", ["Hash Table", "Two Pointers", "Greedy"]],
  ["valid-parenthesis-string", "678", "Valid Parenthesis String", "Medium", "greedy", ["String", "DP", "Greedy", "Stack"]],

  // Intervals
  ["insert-interval", "57", "Insert Interval", "Medium", "merge-intervals", ["Array", "Intervals"]],
  ["merge-intervals", "56", "Merge Intervals", "Medium", "merge-intervals", ["Array", "Sorting", "Intervals"]],
  ["non-overlapping-intervals", "435", "Non-overlapping Intervals", "Medium", "merge-intervals", ["Array", "Greedy", "Intervals"]],
  ["meeting-rooms", "252", "Meeting Rooms", "Easy", "merge-intervals", ["Array", "Sorting", "Intervals"]],
  ["meeting-rooms-ii", "253", "Meeting Rooms II", "Medium", "merge-intervals", ["Array", "Heap", "Intervals"]],
  ["minimum-interval-to-include-each-query", "1851", "Minimum Interval to Include Each Query", "Hard", "merge-intervals", ["Array", "Heap", "Intervals"]],

  // Math & Geometry
  ["rotate-image", "48", "Rotate Image", "Medium", "math-geometry", ["Array", "Math", "Matrix"]],
  ["spiral-matrix", "54", "Spiral Matrix", "Medium", "math-geometry", ["Array", "Matrix", "Simulation"]],
  ["set-matrix-zeroes", "73", "Set Matrix Zeroes", "Medium", "math-geometry", ["Array", "Matrix"]],
  ["happy-number", "202", "Happy Number", "Easy", "math-geometry", ["Hash Table", "Math", "Two Pointers"]],
  ["plus-one", "66", "Plus One", "Easy", "math-geometry", ["Array", "Math"]],
  ["pow-x-n", "50", "Pow(x, n)", "Medium", "math-geometry", ["Math", "Recursion"]],
  ["multiply-strings", "43", "Multiply Strings", "Medium", "math-geometry", ["Math", "String", "Simulation"]],
  ["detect-squares", "2013", "Detect Squares", "Medium", "math-geometry", ["Array", "Hash Table", "Design"]],

  // Bit Manipulation
  ["single-number", "136", "Single Number", "Easy", "bit-manipulation", ["Array", "Bit Manipulation"]],
  ["number-of-1-bits", "191", "Number of 1 Bits", "Easy", "bit-manipulation", ["Bit Manipulation"]],
  ["counting-bits", "338", "Counting Bits", "Easy", "bit-manipulation", ["DP", "Bit Manipulation"]],
  ["reverse-bits", "190", "Reverse Bits", "Easy", "bit-manipulation", ["Divide and Conquer", "Bit Manipulation"]],
  ["missing-number", "268", "Missing Number", "Easy", "bit-manipulation", ["Array", "Math", "Bit Manipulation"]],
  ["sum-of-two-integers", "371", "Sum of Two Integers", "Medium", "bit-manipulation", ["Math", "Bit Manipulation"]],
  ["reverse-integer", "7", "Reverse Integer", "Medium", "bit-manipulation", ["Math"]],
]

export const seedProblems: Problem[] = NEETCODE_150.map(
  ([lcSlug, lcQuestionId, title, difficulty, primaryPatternSlug, topicTags]) => ({
    id: `lc-${lcQuestionId}`,
    lcSlug,
    lcQuestionId,
    title,
    difficulty,
    primaryPatternSlug,
    topicTags,
  }),
)

const allSlugs = seedProblems.map((problem) => problem.lcSlug)

/** Canonical Blind 75 (all within the NeetCode 150 catalog). */
const BLIND_75 = [
  "two-sum", "best-time-to-buy-and-sell-stock", "contains-duplicate", "product-of-array-except-self",
  "maximum-subarray", "maximum-product-subarray", "find-minimum-in-rotated-sorted-array",
  "search-in-rotated-sorted-array", "3sum", "container-with-most-water", "sum-of-two-integers",
  "number-of-1-bits", "counting-bits", "missing-number", "reverse-bits", "climbing-stairs",
  "coin-change", "longest-increasing-subsequence", "longest-common-subsequence", "word-break",
  "combination-sum", "house-robber", "house-robber-ii", "decode-ways", "unique-paths", "jump-game",
  "clone-graph", "course-schedule", "pacific-atlantic-water-flow", "number-of-islands",
  "longest-consecutive-sequence", "alien-dictionary", "graph-valid-tree",
  "number-of-connected-components-in-an-undirected-graph", "insert-interval", "merge-intervals",
  "non-overlapping-intervals", "meeting-rooms", "meeting-rooms-ii", "reverse-linked-list",
  "linked-list-cycle", "merge-two-sorted-lists", "merge-k-sorted-lists",
  "remove-nth-node-from-end-of-list", "reorder-list", "set-matrix-zeroes", "spiral-matrix",
  "rotate-image", "word-search", "longest-substring-without-repeating-characters",
  "longest-repeating-character-replacement", "minimum-window-substring", "valid-anagram",
  "group-anagrams", "valid-parentheses", "valid-palindrome", "longest-palindromic-substring",
  "palindromic-substrings", "encode-and-decode-strings", "maximum-depth-of-binary-tree", "same-tree",
  "invert-binary-tree", "binary-tree-maximum-path-sum", "binary-tree-level-order-traversal",
  "serialize-and-deserialize-binary-tree", "subtree-of-another-tree",
  "construct-binary-tree-from-preorder-and-inorder-traversal", "validate-binary-search-tree",
  "kth-smallest-element-in-a-bst", "lowest-common-ancestor-of-a-binary-search-tree",
  "implement-trie-prefix-tree", "design-add-and-search-words-data-structure", "word-search-ii",
  "find-median-from-data-stream", "top-k-frequent-elements",
]

/** Striver SDE — a curated cross-topic subset drawn from the catalog. */
const STRIVER_SDE = [
  "set-matrix-zeroes", "spiral-matrix", "rotate-image", "merge-intervals", "two-sum", "3sum",
  "maximum-subarray", "jump-game", "best-time-to-buy-and-sell-stock", "reverse-linked-list",
  "merge-two-sorted-lists", "remove-nth-node-from-end-of-list", "add-two-numbers", "reorder-list",
  "linked-list-cycle", "find-the-duplicate-number", "valid-parentheses", "min-stack",
  "largest-rectangle-in-histogram", "daily-temperatures", "longest-substring-without-repeating-characters",
  "binary-search", "search-in-rotated-sorted-array", "median-of-two-sorted-arrays", "koko-eating-bananas",
  "invert-binary-tree", "maximum-depth-of-binary-tree", "binary-tree-level-order-traversal",
  "validate-binary-search-tree", "lowest-common-ancestor-of-a-binary-search-tree",
  "binary-tree-maximum-path-sum", "number-of-islands", "course-schedule", "clone-graph",
  "implement-trie-prefix-tree", "climbing-stairs", "house-robber", "coin-change", "edit-distance",
  "longest-common-subsequence", "subsets", "permutations", "combination-sum", "n-queens",
  "word-search", "kth-largest-element-in-an-array", "find-median-from-data-stream",
]

export const seedSheets: Sheet[] = [
  { id: "sheet-neetcode-150", name: "NeetCode 150", slug: "neetcode-150", problemSlugs: allSlugs, solvedCount: 0 },
  {
    id: "sheet-blind-75",
    name: "Blind 75",
    slug: "blind-75",
    problemSlugs: BLIND_75.filter((slug) => allSlugs.includes(slug)),
    solvedCount: 0,
  },
  {
    id: "sheet-striver-sde",
    name: "Striver SDE Sheet",
    slug: "striver-sde",
    problemSlugs: STRIVER_SDE.filter((slug) => allSlugs.includes(slug)),
    solvedCount: 0,
  },
]

export function getProblemBySlug(slug: string): Problem | undefined {
  return seedProblems.find((problem) => problem.lcSlug === slug)
}

export function getSheetBySlug(slug: string): Sheet | undefined {
  return seedSheets.find((sheet) => sheet.slug === slug)
}
