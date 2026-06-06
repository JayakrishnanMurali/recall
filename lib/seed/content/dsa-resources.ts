import type { SeedResource } from "../shape"

/**
 * Curated "Go deeper" resources per DSA pattern (keyed by pattern slug). Every
 * URL here is hand-verified to resolve (WebFetch-confirmed) — broken links erode
 * trust in the one place you turn when stuck, so a missing resource is preferable
 * to a wrong one. Surfaced under each pattern's lesson on /tracks/dsa.
 *
 * Videos are intentionally absent: per-pattern YouTube links couldn't be verified
 * to the official channel without risk of copycats, and a wrong link is worse than
 * none. Add NeetCode video URLs here as you confirm them while studying.
 */
export const dsaResources: Record<string, SeedResource[]> = {
  "sliding-window": [
    { kind: "article", label: "GeeksforGeeks — Sliding Window Technique", url: "https://www.geeksforgeeks.org/dsa/window-sliding-technique/" },
  ],
  "two-pointers": [
    { kind: "article", label: "GeeksforGeeks — Two Pointers Technique", url: "https://www.geeksforgeeks.org/dsa/two-pointers-technique/" },
  ],
  "fast-slow-pointers": [
    { kind: "article", label: "GeeksforGeeks — Floyd's Cycle Finding Algorithm", url: "https://www.geeksforgeeks.org/dsa/floyds-cycle-finding-algorithm/" },
  ],
  hashing: [
    { kind: "visualization", label: "VisuAlgo — Hash Table", url: "https://visualgo.net/en/hashtable" },
    { kind: "article", label: "GeeksforGeeks — Hashing in Data Structures", url: "https://www.geeksforgeeks.org/dsa/hashing-data-structure/" },
  ],
  "prefix-sum": [
    { kind: "article", label: "GeeksforGeeks — Prefix Sum Array", url: "https://www.geeksforgeeks.org/dsa/prefix-sum-array-implementation-applications-competitive-programming/" },
  ],
  stack: [
    { kind: "visualization", label: "USFCA — Stack (Array Implementation)", url: "https://www.cs.usfca.edu/~galles/visualization/StackArray.html" },
    { kind: "article", label: "GeeksforGeeks — Stack Data Structure", url: "https://www.geeksforgeeks.org/dsa/stack-data-structure/" },
  ],
  "monotonic-stack": [
    { kind: "article", label: "GeeksforGeeks — Introduction to Monotonic Stack", url: "https://www.geeksforgeeks.org/dsa/introduction-to-monotonic-stack-2/" },
  ],
  "binary-search": [
    { kind: "visualization", label: "USFCA — Binary and Linear Search", url: "https://www.cs.usfca.edu/~galles/visualization/Search.html" },
    { kind: "article", label: "GeeksforGeeks — Binary Search", url: "https://www.geeksforgeeks.org/dsa/binary-search/" },
  ],
  "binary-search-on-answer": [
    { kind: "article", label: "GeeksforGeeks — Binary Search on Answer", url: "https://www.geeksforgeeks.org/dsa/binary-search-on-answer-tutorial-with-problems/" },
  ],
  "linked-list": [
    { kind: "visualization", label: "VisuAlgo — Linked List", url: "https://visualgo.net/en/list" },
    { kind: "article", label: "GeeksforGeeks — Linked List Data Structure", url: "https://www.geeksforgeeks.org/dsa/linked-list-data-structure/" },
  ],
  "binary-tree": [
    { kind: "visualization", label: "VisuAlgo — Binary Search Tree", url: "https://visualgo.net/en/bst" },
    { kind: "article", label: "GeeksforGeeks — Introduction to Binary Tree", url: "https://www.geeksforgeeks.org/dsa/introduction-to-binary-tree/" },
  ],
  heap: [
    { kind: "visualization", label: "VisuAlgo — Binary Heap", url: "https://visualgo.net/en/heap" },
    { kind: "article", label: "GeeksforGeeks — Heap Data Structure", url: "https://www.geeksforgeeks.org/dsa/heap-data-structure/" },
  ],
  "top-k-heap": [
    { kind: "article", label: "GeeksforGeeks — K Largest (or Smallest) Elements", url: "https://www.geeksforgeeks.org/dsa/k-largestor-smallest-elements-in-an-array/" },
  ],
  trie: [
    { kind: "visualization", label: "USFCA — Trie (Prefix Tree)", url: "https://www.cs.usfca.edu/~galles/visualization/Trie.html" },
    { kind: "article", label: "GeeksforGeeks — Trie | Insert and Search", url: "https://www.geeksforgeeks.org/dsa/trie-insert-and-search/" },
  ],
  "merge-intervals": [
    { kind: "article", label: "GeeksforGeeks — Merge Overlapping Intervals", url: "https://www.geeksforgeeks.org/dsa/merging-intervals/" },
  ],
  bfs: [
    { kind: "visualization", label: "VisuAlgo — Graph Traversal (DFS/BFS)", url: "https://visualgo.net/en/dfsbfs" },
    { kind: "article", label: "GeeksforGeeks — BFS for a Graph", url: "https://www.geeksforgeeks.org/dsa/breadth-first-search-or-bfs-for-a-graph/" },
  ],
  dfs: [
    { kind: "visualization", label: "VisuAlgo — Graph Traversal (DFS/BFS)", url: "https://visualgo.net/en/dfsbfs" },
    { kind: "article", label: "GeeksforGeeks — DFS for a Graph", url: "https://www.geeksforgeeks.org/dsa/depth-first-search-or-dfs-for-a-graph/" },
  ],
  "topological-sort": [
    { kind: "visualization", label: "VisuAlgo — Graph Traversal (Topological Sort)", url: "https://visualgo.net/en/dfsbfs" },
    { kind: "article", label: "GeeksforGeeks — Topological Sorting", url: "https://www.geeksforgeeks.org/dsa/topological-sorting/" },
  ],
  "union-find": [
    { kind: "visualization", label: "VisuAlgo — Union-Find Disjoint Sets", url: "https://visualgo.net/en/ufds" },
    { kind: "article", label: "GeeksforGeeks — Introduction to Disjoint Set (Union-Find)", url: "https://www.geeksforgeeks.org/dsa/introduction-to-disjoint-set-data-structure-or-union-find-algorithm/" },
  ],
  "advanced-graphs": [
    { kind: "visualization", label: "VisuAlgo — Single-Source Shortest Paths", url: "https://visualgo.net/en/sssp" },
    { kind: "article", label: "GeeksforGeeks — Dijkstra's Shortest Path", url: "https://www.geeksforgeeks.org/dsa/dijkstras-shortest-path-algorithm-greedy-algo-7/" },
  ],
  "dynamic-programming-1d": [
    { kind: "visualization", label: "USFCA — DP Making Change", url: "https://www.cs.usfca.edu/~galles/visualization/DPChange.html" },
    { kind: "article", label: "GeeksforGeeks — Introduction to Dynamic Programming", url: "https://www.geeksforgeeks.org/dsa/introduction-to-dynamic-programming-data-structures-and-algorithm-tutorials/" },
  ],
  "dynamic-programming-2d": [
    { kind: "visualization", label: "USFCA — DP Longest Common Subsequence", url: "https://www.cs.usfca.edu/~galles/visualization/DPLCS.html" },
    { kind: "article", label: "GeeksforGeeks — Longest Common Subsequence (DP)", url: "https://www.geeksforgeeks.org/dsa/longest-common-subsequence-dp-4/" },
  ],
  greedy: [
    { kind: "article", label: "GeeksforGeeks — Greedy Algorithms", url: "https://www.geeksforgeeks.org/dsa/greedy-algorithms/" },
  ],
  backtracking: [
    { kind: "visualization", label: "USFCA — Recursive N-Queens", url: "https://www.cs.usfca.edu/~galles/visualization/RecQueens.html" },
    { kind: "article", label: "GeeksforGeeks — Backtracking Algorithms", url: "https://www.geeksforgeeks.org/dsa/backtracking-algorithms/" },
  ],
  "bit-manipulation": [
    { kind: "visualization", label: "VisuAlgo — Bitmask", url: "https://visualgo.net/en/bitmask" },
    { kind: "article", label: "GeeksforGeeks — All About Bit Manipulation", url: "https://www.geeksforgeeks.org/dsa/all-about-bit-manipulation/" },
  ],
  "math-geometry": [
    { kind: "article", label: "GeeksforGeeks — Geometric Algorithms", url: "https://www.geeksforgeeks.org/dsa/geometric-algorithms/" },
  ],
}
