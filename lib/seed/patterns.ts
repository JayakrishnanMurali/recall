import type { Pattern } from "@/lib/types"

/**
 * Authored pattern catalog (PRD §06). Lessons, templates, and triggers are
 * hand-written — no AI generation. Mastery/solved numbers are seed values for
 * the foundation UI; later phases compute them from attempts + FSRS.
 */
export const seedPatterns: Pattern[] = [
  {
    id: "p-sliding-window",
    name: "Sliding Window",
    slug: "sliding-window",
    trigger:
      "Contiguous subarray/substring + optimise a window quantity (longest, shortest, sum, count).",
    complexity: { time: "O(n)", space: "O(1)–O(k)" },
    mastery: 64,
    problemsSolved: 8,
    lessonMarkdown:
      "Maintain a window `[left, right]` and an invariant about its contents. Expand `right` to include elements; when the invariant breaks, shrink from `left`. The whole array is scanned at most twice, giving linear time. The skill is naming the exact invariant the window preserves.",
    templateCode: `function slidingWindow(arr) {
  let left = 0
  let best = 0
  const window = new Map()
  for (let right = 0; right < arr.length; right++) {
    // 1. include arr[right] in the window
    window.set(arr[right], (window.get(arr[right]) ?? 0) + 1)
    // 2. shrink while the invariant is violated
    while (/* invariant broken */ false) {
      window.set(arr[left], window.get(arr[left]) - 1)
      left++
    }
    // 3. record the answer for this valid window
    best = Math.max(best, right - left + 1)
  }
  return best
}`,
    pitfalls: [
      "Off-by-one when shrinking — decide if the window is inclusive on both ends.",
      "Forgetting to update the answer after shrinking, not only after expanding.",
    ],
  },
  {
    id: "p-two-pointers",
    name: "Two Pointers",
    slug: "two-pointers",
    trigger:
      "Sorted array, pair/triplet sums, or partitioning — move two indices toward each other.",
    complexity: { time: "O(n)", space: "O(1)" },
    mastery: 71,
    problemsSolved: 9,
    lessonMarkdown:
      "Place pointers at opposite ends (or both at the start) and move them based on a comparison, discarding impossible states in one pass. Requires sorted input or a monotonic property. Replaces an O(n²) nested loop with O(n).",
    templateCode: `function twoSumSorted(nums, target) {
  let left = 0
  let right = nums.length - 1
  while (left < right) {
    const sum = nums[left] + nums[right]
    if (sum === target) return [left, right]
    if (sum < target) left++
    else right--
  }
  return [-1, -1]
}`,
    pitfalls: [
      "Applying it to unsorted input without realising the monotonic property is gone.",
      "Skipping duplicates incorrectly in triplet problems.",
    ],
  },
  {
    id: "p-fast-slow",
    name: "Fast & Slow Pointers",
    slug: "fast-slow-pointers",
    trigger:
      "Linked-list cycle detection, finding the middle, or cycle-in-sequence problems.",
    complexity: { time: "O(n)", space: "O(1)" },
    mastery: 58,
    problemsSolved: 5,
    lessonMarkdown:
      "Advance one pointer one step and another two steps. They meet iff there is a cycle; the meeting point plus a reset gives the cycle entry (Floyd's). Also finds the middle node in a single pass.",
    templateCode: `function hasCycle(head) {
  let slow = head
  let fast = head
  while (fast && fast.next) {
    slow = slow.next
    fast = fast.next.next
    if (slow === fast) return true
  }
  return false
}`,
    pitfalls: [
      "Dereferencing fast.next.next without the fast && fast.next guard.",
    ],
  },
  {
    id: "p-hashing",
    name: "Hashing",
    slug: "hashing",
    trigger:
      "Need O(1) lookup of seen values, frequency counts, or grouping by a key.",
    complexity: { time: "O(n)", space: "O(n)" },
    mastery: 82,
    problemsSolved: 12,
    lessonMarkdown:
      "Trade space for time: a hash map turns a repeated linear search into a constant-time lookup. Common shapes are seen-set, frequency map, and complement lookup. Choosing the right key (canonical form, tuple, sorted string) is the whole game.",
    templateCode: `function twoSum(nums, target) {
  const seen = new Map() // value -> index
  for (let i = 0; i < nums.length; i++) {
    const need = target - nums[i]
    if (seen.has(need)) return [seen.get(need), i]
    seen.set(nums[i], i)
  }
  return []
}`,
    pitfalls: [
      "Inserting the current element before checking for its complement.",
      "Using an object instead of a Map and tripping over numeric-string keys.",
    ],
  },
  {
    id: "p-binary-search",
    name: "Binary Search",
    slug: "binary-search",
    trigger: "Sorted (or rotated-sorted) array; halve the search space each step.",
    complexity: { time: "O(log n)", space: "O(1)" },
    mastery: 67,
    problemsSolved: 7,
    lessonMarkdown:
      "Repeatedly discard half the range using a comparison against the midpoint. The hard part is the loop invariant and boundary updates — pick `[lo, hi]` vs `[lo, hi)` and stay consistent.",
    templateCode: `function binarySearch(nums, target) {
  let lo = 0
  let hi = nums.length - 1
  while (lo <= hi) {
    const mid = lo + ((hi - lo) >> 1)
    if (nums[mid] === target) return mid
    if (nums[mid] < target) lo = mid + 1
    else hi = mid - 1
  }
  return -1
}`,
    pitfalls: [
      "Overflow-style mid = (lo+hi)/2 and inconsistent boundary updates causing infinite loops.",
    ],
  },
  {
    id: "p-binary-search-answer",
    name: "Binary Search on Answer",
    slug: "binary-search-on-answer",
    trigger:
      "Minimise/maximise a value where a feasibility check is monotonic (capacity, speed, days).",
    complexity: { time: "O(n log range)", space: "O(1)" },
    mastery: 41,
    problemsSolved: 3,
    lessonMarkdown:
      "When the answer lives in a numeric range and `feasible(x)` flips from false→true (or true→false) exactly once, binary-search the range and call `feasible` at the midpoint. The array need not be sorted — the predicate is what's monotonic.",
    templateCode: `function minCapacity(weights, days) {
  const feasible = (cap) => {
    let needed = 1, load = 0
    for (const w of weights) {
      if (load + w > cap) { needed++; load = 0 }
      load += w
    }
    return needed <= days
  }
  let lo = Math.max(...weights)
  let hi = weights.reduce((a, b) => a + b, 0)
  while (lo < hi) {
    const mid = lo + ((hi - lo) >> 1)
    if (feasible(mid)) hi = mid
    else lo = mid + 1
  }
  return lo
}`,
    pitfalls: [
      "Getting the lo/hi initial bounds wrong (must bracket the true answer).",
      "Confusing which direction the predicate flips.",
    ],
  },
  {
    id: "p-monotonic-stack",
    name: "Monotonic Stack",
    slug: "monotonic-stack",
    trigger:
      "Next/previous greater or smaller element; spans; histogram-style problems.",
    complexity: { time: "O(n)", space: "O(n)" },
    mastery: 49,
    problemsSolved: 4,
    lessonMarkdown:
      "Keep a stack whose values stay monotonic. When a new element breaks monotonicity, pop — each pop resolves an answer for the popped element. Every element is pushed and popped once, so it's linear.",
    templateCode: `function nextGreater(nums) {
  const result = new Array(nums.length).fill(-1)
  const stack = [] // indices, values decreasing
  for (let i = 0; i < nums.length; i++) {
    while (stack.length && nums[i] > nums[stack[stack.length - 1]]) {
      result[stack.pop()] = nums[i]
    }
    stack.push(i)
  }
  return result
}`,
    pitfalls: [
      "Storing values instead of indices when you need positions.",
      "Wrong comparison direction (increasing vs decreasing stack).",
    ],
  },
  {
    id: "p-top-k-heap",
    name: "Top-K Heap",
    slug: "top-k-heap",
    trigger: "K-th largest/smallest, K most frequent, or a streaming top-K.",
    complexity: { time: "O(n log k)", space: "O(k)" },
    mastery: 55,
    problemsSolved: 5,
    lessonMarkdown:
      "Maintain a heap of size k: a min-heap for the k largest, a max-heap for the k smallest. Each element is pushed and possibly popped in O(log k). Beats full sort when k ≪ n.",
    templateCode: `function kLargest(nums, k) {
  const minHeap = new MinHeap() // size-bounded at k
  for (const x of nums) {
    minHeap.push(x)
    if (minHeap.size() > k) minHeap.pop()
  }
  return minHeap.peek() // k-th largest
}`,
    pitfalls: [
      "Using a max-heap for k-largest and paying O(n log n) instead of O(n log k).",
    ],
  },
  {
    id: "p-merge-intervals",
    name: "Merge Intervals",
    slug: "merge-intervals",
    trigger: "Overlapping ranges — merge, insert, count meeting rooms.",
    complexity: { time: "O(n log n)", space: "O(n)" },
    mastery: 60,
    problemsSolved: 6,
    lessonMarkdown:
      "Sort by start, then sweep: extend the current interval while the next one overlaps, otherwise emit it and start fresh. Sorting dominates the cost.",
    templateCode: `function merge(intervals) {
  intervals.sort((a, b) => a[0] - b[0])
  const result = [intervals[0]]
  for (let i = 1; i < intervals.length; i++) {
    const last = result[result.length - 1]
    if (intervals[i][0] <= last[1]) {
      last[1] = Math.max(last[1], intervals[i][1])
    } else {
      result.push(intervals[i])
    }
  }
  return result
}`,
    pitfalls: [
      "Forgetting to sort first, or using < instead of <= for touching intervals.",
    ],
  },
  {
    id: "p-backtracking",
    name: "Backtracking",
    slug: "backtracking",
    trigger:
      "Enumerate all combinations/permutations/subsets, or constraint search (N-Queens, Sudoku).",
    complexity: { time: "exponential", space: "O(depth)" },
    mastery: 44,
    problemsSolved: 4,
    lessonMarkdown:
      "Build a candidate incrementally, recurse, then undo the last choice (the 'backtrack'). Prune branches that can't lead to a valid answer. The template is choose → explore → un-choose.",
    templateCode: `function subsets(nums) {
  const result = []
  const path = []
  const dfs = (start) => {
    result.push([...path])
    for (let i = start; i < nums.length; i++) {
      path.push(nums[i])      // choose
      dfs(i + 1)              // explore
      path.pop()              // un-choose
    }
  }
  dfs(0)
  return result
}`,
    pitfalls: [
      "Pushing a reference to `path` instead of a copy.",
      "Wrong start index causing duplicate combinations.",
    ],
  },
  {
    id: "p-bfs",
    name: "Breadth-First Search",
    slug: "bfs",
    trigger:
      "Shortest path in an unweighted graph/grid, level-order traversal, spreading processes.",
    complexity: { time: "O(V + E)", space: "O(V)" },
    mastery: 63,
    problemsSolved: 7,
    lessonMarkdown:
      "A queue processes nodes in waves of increasing distance, so the first time you reach a node is via a shortest path. Mark nodes visited on enqueue, not dequeue, to avoid duplicates.",
    templateCode: `function bfs(start, neighbors) {
  const queue = [start]
  const visited = new Set([start])
  let level = 0
  while (queue.length) {
    const next = []
    for (const node of queue) {
      for (const n of neighbors(node)) {
        if (!visited.has(n)) { visited.add(n); next.push(n) }
      }
    }
    queue.splice(0, queue.length, ...next)
    level++
  }
  return level
}`,
    pitfalls: [
      "Marking visited on dequeue, letting the same node enter the queue many times.",
    ],
  },
  {
    id: "p-dfs",
    name: "Depth-First Search",
    slug: "dfs",
    trigger:
      "Connected components, path existence, tree/graph traversal, flood fill.",
    complexity: { time: "O(V + E)", space: "O(V)" },
    mastery: 70,
    problemsSolved: 8,
    lessonMarkdown:
      "Dive as deep as possible before backtracking, tracking visited nodes. Natural for connectivity and recursion-friendly tree problems; watch recursion depth on large graphs.",
    templateCode: `function numIslands(grid) {
  let count = 0
  const dfs = (r, c) => {
    if (r < 0 || c < 0 || r >= grid.length || c >= grid[0].length) return
    if (grid[r][c] !== "1") return
    grid[r][c] = "0" // mark visited
    dfs(r + 1, c); dfs(r - 1, c); dfs(r, c + 1); dfs(r, c - 1)
  }
  for (let r = 0; r < grid.length; r++)
    for (let c = 0; c < grid[0].length; c++)
      if (grid[r][c] === "1") { count++; dfs(r, c) }
  return count
}`,
    pitfalls: [
      "Missing the visited mark, causing infinite recursion on cyclic graphs.",
    ],
  },
  {
    id: "p-topological-sort",
    name: "Topological Sort",
    slug: "topological-sort",
    trigger:
      "Ordering with dependencies / prerequisites; detecting cycles in a DAG.",
    complexity: { time: "O(V + E)", space: "O(V)" },
    mastery: 38,
    problemsSolved: 3,
    lessonMarkdown:
      "Kahn's algorithm repeatedly removes a node with in-degree zero. If you can't remove all nodes, a cycle exists. Produces a valid dependency order.",
    templateCode: `function topoSort(numNodes, edges) {
  const adj = Array.from({ length: numNodes }, () => [])
  const indegree = new Array(numNodes).fill(0)
  for (const [u, v] of edges) { adj[u].push(v); indegree[v]++ }
  const queue = []
  for (let i = 0; i < numNodes; i++) if (indegree[i] === 0) queue.push(i)
  const order = []
  while (queue.length) {
    const node = queue.shift()
    order.push(node)
    for (const n of adj[node]) if (--indegree[n] === 0) queue.push(n)
  }
  return order.length === numNodes ? order : [] // [] = cycle
}`,
    pitfalls: [
      "Forgetting the cycle check (order.length !== numNodes).",
    ],
  },
  {
    id: "p-union-find",
    name: "Union-Find",
    slug: "union-find",
    trigger:
      "Dynamic connectivity, grouping, counting components, cycle detection in undirected graphs.",
    complexity: { time: "near O(1) amortised", space: "O(n)" },
    mastery: 35,
    problemsSolved: 2,
    lessonMarkdown:
      "Disjoint-set forest with path compression and union by rank gives near-constant find/union. Ideal when edges arrive incrementally and you keep asking 'are these connected?'.",
    templateCode: `class DSU {
  constructor(n) { this.parent = [...Array(n).keys()]; this.rank = new Array(n).fill(0) }
  find(x) { return this.parent[x] === x ? x : (this.parent[x] = this.find(this.parent[x])) }
  union(a, b) {
    const ra = this.find(a), rb = this.find(b)
    if (ra === rb) return false
    if (this.rank[ra] < this.rank[rb]) this.parent[ra] = rb
    else if (this.rank[ra] > this.rank[rb]) this.parent[rb] = ra
    else { this.parent[rb] = ra; this.rank[ra]++ }
    return true
  }
}`,
    pitfalls: [
      "Skipping path compression and degrading to O(n) per find.",
    ],
  },
  {
    id: "p-dp-1d",
    name: "Dynamic Programming (1D)",
    slug: "dynamic-programming-1d",
    trigger:
      "Optimal/counting over a sequence where the answer at i depends on a few earlier answers.",
    complexity: { time: "O(n)", space: "O(n) → O(1)" },
    mastery: 52,
    problemsSolved: 6,
    lessonMarkdown:
      "Define dp[i] precisely in words, find the recurrence from smaller indices, set base cases, then iterate. Many 1D DPs collapse to O(1) space by keeping only the last few values.",
    templateCode: `function climbStairs(n) {
  // dp[i] = number of ways to reach step i
  let prev = 1, cur = 1
  for (let i = 2; i <= n; i++) {
    const next = prev + cur
    prev = cur
    cur = next
  }
  return cur
}`,
    pitfalls: [
      "Vague dp definition leading to a wrong recurrence.",
      "Off-by-one base cases.",
    ],
  },
  {
    id: "p-dp-2d",
    name: "Dynamic Programming (2D / Grid)",
    slug: "dynamic-programming-2d",
    trigger:
      "Two sequences (edit distance, LCS) or grid paths where state needs two indices.",
    complexity: { time: "O(n·m)", space: "O(n·m) → O(m)" },
    mastery: 33,
    problemsSolved: 3,
    lessonMarkdown:
      "State is a 2D table dp[i][j]. Fill it in dependency order (usually top-left to bottom-right) using neighbouring cells. Often reducible to one or two rows of space.",
    templateCode: `function longestCommonSubsequence(a, b) {
  const dp = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0))
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = a[i - 1] === b[j - 1]
        ? dp[i - 1][j - 1] + 1
        : Math.max(dp[i - 1][j], dp[i][j - 1])
    }
  }
  return dp[a.length][b.length]
}`,
    pitfalls: [
      "Wrong fill order so a cell reads a not-yet-computed neighbour.",
      "Index confusion between the table (1-based) and the strings (0-based).",
    ],
  },
  {
    id: "p-trie",
    name: "Trie",
    slug: "trie",
    trigger: "Prefix queries, autocomplete, word dictionaries, XOR-maximisation.",
    complexity: { time: "O(L) per op", space: "O(N·L)" },
    mastery: 30,
    problemsSolved: 2,
    lessonMarkdown:
      "A prefix tree stores strings character-by-character so shared prefixes share nodes. Insert/search are O(word length), independent of how many words are stored.",
    templateCode: `class Trie {
  constructor() { this.root = {} }
  insert(word) {
    let node = this.root
    for (const ch of word) node = node[ch] ??= {}
    node.isEnd = true
  }
  search(word) {
    let node = this.root
    for (const ch of word) { if (!node[ch]) return false; node = node[ch] }
    return !!node.isEnd
  }
}`,
    pitfalls: [
      "Forgetting the isEnd flag and matching prefixes as whole words.",
    ],
  },
  {
    id: "p-prefix-sum",
    name: "Prefix Sum",
    slug: "prefix-sum",
    trigger:
      "Many range-sum queries, subarray sums equal to k, running aggregates.",
    complexity: { time: "O(n)", space: "O(n)" },
    mastery: 57,
    problemsSolved: 5,
    lessonMarkdown:
      "Precompute cumulative sums so any range sum is a O(1) subtraction. Combined with a hash map of seen prefix sums, it counts subarrays with a target sum in one pass.",
    templateCode: `function subarraySum(nums, k) {
  const seen = new Map([[0, 1]]) // prefixSum -> count
  let sum = 0, count = 0
  for (const x of nums) {
    sum += x
    count += seen.get(sum - k) ?? 0
    seen.set(sum, (seen.get(sum) ?? 0) + 1)
  }
  return count
}`,
    pitfalls: [
      "Forgetting to seed the map with {0: 1} for subarrays starting at index 0.",
    ],
  },
  {
    id: "p-greedy",
    name: "Greedy",
    slug: "greedy",
    trigger:
      "Locally optimal choice provably leads to a global optimum (scheduling, jumps, intervals).",
    complexity: { time: "O(n log n)", space: "O(1)" },
    mastery: 48,
    problemsSolved: 4,
    lessonMarkdown:
      "Make the best immediate choice and never reconsider. The danger is proving the greedy choice is actually safe — often via an exchange argument. When it works it's simpler and faster than DP.",
    templateCode: `function canJump(nums) {
  let reach = 0
  for (let i = 0; i < nums.length; i++) {
    if (i > reach) return false
    reach = Math.max(reach, i + nums[i])
  }
  return true
}`,
    pitfalls: [
      "Assuming greedy works without proving the exchange argument.",
    ],
  },
  {
    id: "p-bit-manipulation",
    name: "Bit Manipulation",
    slug: "bit-manipulation",
    trigger:
      "Sets as bitmasks, XOR tricks, counting bits, single-number problems.",
    complexity: { time: "O(n)", space: "O(1)" },
    mastery: 40,
    problemsSolved: 3,
    lessonMarkdown:
      "Treat integers as bit sets. XOR cancels pairs, `x & -x` isolates the lowest set bit, and masks represent subsets compactly. Powerful for problems with a small universe of items.",
    templateCode: `function singleNumber(nums) {
  // every value appears twice except one; XOR cancels the pairs
  let acc = 0
  for (const x of nums) acc ^= x
  return acc
}`,
    pitfalls: [
      "JS bitwise ops coerce to 32-bit signed ints — watch large values.",
    ],
  },
  {
    id: "p-binary-tree",
    name: "Binary Tree",
    slug: "binary-tree",
    trigger:
      "Tree traversal, depth/height, BST validation, ancestors, path sums — recurse on left/right.",
    complexity: { time: "O(n)", space: "O(h)" },
    mastery: 0,
    problemsSolved: 0,
    lessonMarkdown:
      "Most tree problems are a recursion: do something with the node, recurse left and right, combine. Decide what each call returns and what it does on the way down vs up. BSTs add the ordering invariant (left < node < right) which lets you prune.",
    templateCode: `function dfs(node) {
  if (!node) return 0 // base case
  const left = dfs(node.left)
  const right = dfs(node.right)
  // combine results on the way up
  return Math.max(left, right) + 1
}`,
    pitfalls: [
      "Missing the null base case.",
      "For BSTs, validating against the parent only instead of a (min, max) range.",
    ],
  },
  {
    id: "p-linked-list",
    name: "Linked List",
    slug: "linked-list",
    trigger:
      "Reverse, merge, reorder, or remove nodes; pointer surgery with a dummy head.",
    complexity: { time: "O(n)", space: "O(1)" },
    mastery: 0,
    problemsSolved: 0,
    lessonMarkdown:
      "Use a dummy head node to avoid special-casing the first element, and keep `prev`/`curr` pointers. Most manipulations are about carefully rewiring `next` pointers in the right order so you don't lose the rest of the list.",
    templateCode: `function reverseList(head) {
  let prev = null
  let curr = head
  while (curr) {
    const next = curr.next
    curr.next = prev
    prev = curr
    curr = next
  }
  return prev
}`,
    pitfalls: [
      "Losing the rest of the list by overwriting next before saving it.",
      "Forgetting the dummy head and special-casing the first node.",
    ],
  },
  {
    id: "p-stack",
    name: "Stack",
    slug: "stack",
    trigger:
      "Matching pairs, undo/most-recent semantics, expression evaluation, nested structures.",
    complexity: { time: "O(n)", space: "O(n)" },
    mastery: 0,
    problemsSolved: 0,
    lessonMarkdown:
      "A LIFO stack tracks the most-recent-unresolved thing — perfect for matching brackets, evaluating RPN, or supporting an auxiliary min. Push on open/operand, pop on close/operator.",
    templateCode: `function isValid(s) {
  const pairs = { ")": "(", "]": "[", "}": "{" }
  const stack = []
  for (const ch of s) {
    if (ch in pairs) {
      if (stack.pop() !== pairs[ch]) return false
    } else {
      stack.push(ch)
    }
  }
  return stack.length === 0
}`,
    pitfalls: [
      "Forgetting to check the stack is non-empty before popping.",
      "Not verifying the stack is empty at the end.",
    ],
  },
  {
    id: "p-heap",
    name: "Heap / Priority Queue",
    slug: "heap",
    trigger:
      "Repeatedly need the min/max, merge k sorted streams, schedule by priority, running median.",
    complexity: { time: "O(n log n)", space: "O(n)" },
    mastery: 0,
    problemsSolved: 0,
    lessonMarkdown:
      "A heap gives O(log n) insert and O(1) peek of the extreme element — ideal when you keep asking for the current best. Two heaps (a max-heap + min-heap) maintain a running median.",
    templateCode: `function lastStoneWeight(stones) {
  const heap = new MaxHeap(stones)
  while (heap.size() > 1) {
    const a = heap.pop()
    const b = heap.pop()
    if (a !== b) heap.push(a - b)
  }
  return heap.size() ? heap.peek() : 0
}`,
    pitfalls: [
      "Reaching for a heap when a single pass / bucket sort would do.",
      "Forgetting JS has no built-in heap — you must implement or import one.",
    ],
  },
  {
    id: "p-advanced-graphs",
    name: "Advanced Graphs",
    slug: "advanced-graphs",
    trigger:
      "Weighted shortest path (Dijkstra), minimum spanning tree (Prim/Kruskal), Eulerian path.",
    complexity: { time: "O(E log V)", space: "O(V + E)" },
    mastery: 0,
    problemsSolved: 0,
    lessonMarkdown:
      "When edges have weights, plain BFS no longer gives shortest paths — use Dijkstra (a min-heap of (dist, node)) for non-negative weights, or Prim/Kruskal for an MST. The heap is what makes these efficient.",
    templateCode: `function dijkstra(start, adj) {
  const dist = new Map([[start, 0]])
  const heap = new MinHeap([[0, start]]) // [distance, node]
  while (heap.size()) {
    const [d, node] = heap.pop()
    if (d > (dist.get(node) ?? Infinity)) continue
    for (const [next, weight] of adj.get(node) ?? []) {
      const nd = d + weight
      if (nd < (dist.get(next) ?? Infinity)) {
        dist.set(next, nd)
        heap.push([nd, next])
      }
    }
  }
  return dist
}`,
    pitfalls: [
      "Using BFS on a weighted graph and getting wrong shortest paths.",
      "Not skipping stale heap entries (d > dist[node]).",
    ],
  },
  {
    id: "p-math-geometry",
    name: "Math & Geometry",
    slug: "math-geometry",
    trigger:
      "Matrix rotation/spiral traversal, number theory, coordinate geometry, overflow-safe arithmetic.",
    complexity: { time: "varies", space: "O(1)–O(n)" },
    mastery: 0,
    problemsSolved: 0,
    lessonMarkdown:
      "These reward spotting the pattern: rotate a matrix as transpose + reverse, walk a spiral with shrinking bounds, detect cycles with Floyd. Mind integer overflow and off-by-one on bounds.",
    templateCode: `function rotate(matrix) {
  const n = matrix.length
  // transpose
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++)
      [matrix[i][j], matrix[j][i]] = [matrix[j][i], matrix[i][j]]
  // reverse each row
  for (const row of matrix) row.reverse()
}`,
    pitfalls: [
      "Off-by-one on the spiral / layer bounds.",
      "Integer overflow in languages without BigInt (less an issue in JS).",
    ],
  },
]

export function getPatternBySlug(slug: string): Pattern | undefined {
  return seedPatterns.find((pattern) => pattern.slug === slug)
}
