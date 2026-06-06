/**
 * Frontend-depth tracks (PRD v3 §05 tracks 2–4, plus the owner-added JavaScript
 * Internals track for JS-heavy frontend rounds). The candidate is strong here,
 * so these lean on lessons + recall cards + `explain` exercises (prove from
 * memory, clipboard-graded) rather than build exercises. Authored, no AI.
 */
import type { SeedCompetency, SeedTrack } from "../shape"

/** Helper: an `explain` exercise that asks for a from-memory explanation. */
function explain(slug: string, title: string, prompt: string): SeedCompetency["exercises"] {
  return [
    {
      kind: "explain",
      slug,
      title,
      promptMarkdown: prompt,
      estimateMinutes: 15,
    },
  ]
}

// ── JavaScript Internals / Language Deep Dive ────────────────────────────────
const jsCompetencies: SeedCompetency[] = [
  {
    slug: "js-event-loop",
    name: "Event Loop, Tasks & Microtasks",
    moduleSlug: "js-runtime",
    description: "Call stack, task queue, microtask queue, and ordering guarantees.",
    lesson: {
      bodyMarkdown:
        "JS runs on a single thread with a call stack. When the stack empties, the runtime drains the **microtask queue** (promise callbacks, `queueMicrotask`, `MutationObserver`) **fully**, then takes one **macrotask** (timers, I/O, events), then re-drains microtasks. This is why a `Promise.resolve().then()` always runs before a `setTimeout(…, 0)` scheduled in the same tick. `await` is sugar over `.then` — code after `await` is a microtask.",
      pitfallsMarkdown:
        "- Assuming `setTimeout(0)` runs immediately.\n- Starving the event loop with a microtask that re-queues itself.",
    },
    units: [
      { type: "concept", front: "Microtasks vs macrotasks — which drains first and how fully?", back: "After each macrotask the entire microtask queue is drained before the next macrotask. Promise callbacks are microtasks; timers/events are macrotasks." },
      { type: "fact", front: "Is `await x` a microtask or macrotask continuation?", back: "Microtask — the continuation after await is scheduled like a `.then` callback." },
      { type: "concept", front: "Order: sync log, setTimeout(0), Promise.then — what prints?", back: "sync first, then the promise (microtask), then the timeout (macrotask)." },
    ],
    exercises: explain("explain-event-loop", "Explain the event loop end-to-end", "From memory, explain the JS event loop: call stack, microtask queue, macrotask queue, and the exact drain order. Give the canonical sync/timeout/promise ordering example."),
  },
  {
    slug: "js-closures-scope",
    name: "Closures & Scope",
    moduleSlug: "js-runtime",
    description: "Lexical scope, closures, and the classic loop-variable capture.",
    lesson: {
      bodyMarkdown:
        "A closure is a function plus the lexical environment it was created in. Inner functions keep live references to outer variables, not copies. `let` is block-scoped (fresh binding per loop iteration); `var` is function-scoped (one shared binding) — the source of the classic `for (var i…) setTimeout` bug.",
      pitfallsMarkdown: "- `var` in loops capturing the final value.\n- Memory leaks from closures holding large objects.",
    },
    units: [
      { type: "concept", front: "Why does `for (var i=0;i<3;i++) setTimeout(()=>log(i))` print 3,3,3?", back: "`var` is one function-scoped binding shared by all callbacks; by the time they run, i is 3. `let` creates a fresh per-iteration binding → 0,1,2." },
      { type: "fact", front: "Closure captures: value or reference?", back: "A live reference to the variable binding, not a snapshot of its value." },
    ],
    exercises: explain("explain-closures", "Explain closures and the loop capture bug", "Explain what a closure is, how lexical scoping works, and why var vs let changes the classic setTimeout-in-a-loop output."),
  },
  {
    slug: "js-this-binding",
    name: "`this`, Prototypes & Inheritance",
    moduleSlug: "js-objects",
    description: "this rules, prototype chain, call/apply/bind, class desugaring.",
    lesson: {
      bodyMarkdown:
        "`this` is determined by **call site**: method call → the object; plain call → undefined (strict) or global; `new` → the new instance; arrow → lexically inherited. The prototype chain backs property lookup; `class` is sugar over prototypes + constructor functions.",
      pitfallsMarkdown: "- Passing a method as a callback and losing `this`.\n- Arrow methods on classes capturing the wrong `this` for event handlers (usually desired) vs prototype methods.",
    },
    units: [
      { type: "concept", front: "The four `this` binding rules", back: "Default (undefined/global), implicit (object before the dot), explicit (call/apply/bind), new (the constructed instance). Arrow = lexical, ignores all four." },
      { type: "fact", front: "What does `bind` return?", back: "A new function with `this` (and optionally leading args) permanently fixed." },
    ],
    exercises: explain("explain-this", "Explain `this` binding rules", "Explain how `this` is resolved at a call site across the four binding rules plus arrow functions, and how the prototype chain backs property lookup."),
  },
]

export const jsInternalsTrack: SeedTrack = {
  slug: "javascript-internals",
  name: "JavaScript Internals",
  kind: "mastery",
  blurb: "Language model under pressure: event loop, closures, this, async.",
  modules: [
    { slug: "js-runtime", name: "Runtime & Async", phase: "foundations" },
    { slug: "js-objects", name: "Objects & Types", phase: "foundations" },
  ],
  competencies: jsCompetencies,
}

// ── React Internals ──────────────────────────────────────────────────────────
const reactCompetencies: SeedCompetency[] = [
  {
    slug: "react-render-commit",
    name: "Render & Commit Phases",
    moduleSlug: "react-rendering",
    description: "How React computes and applies updates; render vs commit.",
    lesson: {
      bodyMarkdown:
        "A React update has two phases. **Render** (pure, interruptible, can run twice in StrictMode) builds the next element tree and diffs it against the current fiber tree. **Commit** (synchronous, side-effecting) applies DOM mutations, runs layout effects, then paints, then runs passive effects. Render must be side-effect-free precisely because it can be thrown away or restarted.",
      pitfallsMarkdown: "- Side effects during render.\n- Assuming effects run before paint (only `useLayoutEffect` does).",
    },
    units: [
      { type: "concept", front: "Render phase vs commit phase — purity and interruptibility?", back: "Render: pure, can be paused/restarted/double-invoked; produces the diff. Commit: synchronous, applies DOM changes and runs effects." },
      { type: "fact", front: "useEffect vs useLayoutEffect timing", back: "useLayoutEffect runs synchronously after DOM mutation, before paint. useEffect runs asynchronously after paint." },
    ],
    exercises: explain("explain-react-commit", "Explain React's render & commit phases", "From memory, walk through what happens between a setState call and the screen updating: render phase, reconciliation, commit phase, and where effects fire."),
  },
  {
    slug: "react-reconciliation",
    name: "Reconciliation & Keys",
    moduleSlug: "react-rendering",
    description: "The diffing algorithm, fibers, and why keys matter.",
    lesson: {
      bodyMarkdown:
        "Reconciliation diffs the new tree against the fiber tree. React compares by **type and position**; same type → reuse and update props, different type → unmount + mount. **Keys** let React match elements across reorders instead of by index — index keys break on insert/reorder/delete because they re-associate state with the wrong item.",
      pitfallsMarkdown: "- Index as key in a reorderable list.\n- Expecting state to follow an item when its position changes under an index key.",
    },
    units: [
      { type: "concept", front: "How does React decide to reuse vs recreate a node?", back: "Same element type at the same position → reuse + update props; different type → tear down and rebuild the subtree." },
      { type: "tradeoff", front: "When is an index key actually fine?", back: "Static, append-only lists that never reorder or delete from the middle." },
    ],
    exercises: explain("explain-react-keys", "Explain reconciliation and keys", "Explain React's reconciliation: how it diffs, the role of fibers, and exactly why index keys cause bugs in reorderable lists."),
  },
  {
    slug: "react-hooks-rules",
    name: "Hooks Rules & Closures",
    moduleSlug: "react-state",
    description: "Why hook order matters and the stale-closure trap.",
    lesson: {
      bodyMarkdown:
        "Hooks are stored as an ordered list per fiber; React relies on call order being identical every render, which is why hooks can't be conditional. Each render captures its own props/state in closures — an effect or callback can read **stale** values unless deps/refs are managed. `useRef` gives a mutable box that escapes the closure.",
      pitfallsMarkdown: "- Conditional hooks.\n- Stale closures in effects/event handlers (missing deps).",
    },
    units: [
      { type: "concept", front: "Why must hooks run in the same order every render?", back: "React indexes hook state positionally per fiber; reordering misassigns state to the wrong hook." },
      { type: "concept", front: "What is a stale closure in React?", back: "A callback/effect capturing an old render's state because it wasn't re-created with current deps." },
    ],
    exercises: explain("explain-hooks", "Explain the rules of hooks", "Explain why hooks must be called unconditionally in a fixed order, how React tracks them, and what causes a stale closure."),
  },
]

export const reactInternalsTrack: SeedTrack = {
  slug: "react-internals",
  name: "React Internals",
  kind: "mastery",
  blurb: "Reconciliation, fibers, hooks rules, render/commit, concurrency.",
  modules: [
    { slug: "react-rendering", name: "Rendering Model", phase: "foundations" },
    { slug: "react-state", name: "State & Hooks", phase: "intermediate" },
  ],
  competencies: reactCompetencies,
}

// ── Browser Internals ─────────────────────────────────────────────────────────
const browserCompetencies: SeedCompetency[] = [
  {
    slug: "browser-rendering-pipeline",
    name: "Rendering Pipeline",
    moduleSlug: "browser-paint",
    description: "Parse → style → layout → paint → composite, and what triggers each.",
    lesson: {
      bodyMarkdown:
        "The pixel pipeline: HTML → DOM, CSS → CSSOM, combined into the render tree; then **layout** (geometry), **paint** (rasterise), **composite** (layers to screen). Changing geometry forces layout (reflow); changing color/visibility may only paint; `transform`/`opacity` can be composited on the GPU, skipping layout and paint — the cheapest animations.",
      pitfallsMarkdown: "- Animating `top/left/width` (forces layout) instead of `transform`.\n- Layout thrashing: read-then-write-then-read in a loop.",
    },
    units: [
      { type: "concept", front: "Pixel pipeline stages in order", back: "DOM+CSSOM → render tree → layout → paint → composite." },
      { type: "tradeoff", front: "Why animate transform/opacity over top/left?", back: "transform/opacity skip layout & paint and run on the compositor; top/left force reflow + repaint." },
    ],
    exercises: explain("explain-render-pipeline", "Explain the browser rendering pipeline", "Explain how the browser turns HTML/CSS into pixels, what reflow vs repaint vs composite are, and which CSS properties are cheapest to animate."),
  },
  {
    slug: "browser-network-cache",
    name: "Network & Caching",
    moduleSlug: "browser-network",
    description: "HTTP caching, critical path, and resource loading.",
    lesson: {
      bodyMarkdown:
        "`Cache-Control` governs freshness (`max-age`, `no-cache`, `immutable`); validators (`ETag`/`Last-Modified`) enable 304 revalidation. The critical rendering path is gated by render-blocking CSS and parser-blocking sync scripts; `defer`/`async`/preload/preconnect shape it. HTTP/2 multiplexing removes the old domain-sharding hack.",
      pitfallsMarkdown: "- Long `max-age` on HTML.\n- Sync scripts in <head> blocking parse.",
    },
    units: [
      { type: "fact", front: "ETag's purpose", back: "A content validator enabling conditional requests → 304 Not Modified instead of resending the body." },
      { type: "concept", front: "defer vs async on a script", back: "async: runs as soon as fetched, order not guaranteed, can block. defer: runs after parse in document order. defer is usually right for app code." },
    ],
    exercises: explain("explain-http-cache", "Explain HTTP caching", "Explain Cache-Control freshness vs ETag/Last-Modified revalidation, and how script loading attributes affect the critical rendering path."),
  },
]

export const browserInternalsTrack: SeedTrack = {
  slug: "browser-internals",
  name: "Browser Internals",
  kind: "mastery",
  blurb: "Event loop, rendering pipeline, network, storage, security.",
  modules: [
    { slug: "browser-paint", name: "Rendering & Paint", phase: "foundations" },
    { slug: "browser-network", name: "Network & Caching", phase: "intermediate" },
  ],
  competencies: browserCompetencies,
}

// ── Frontend Performance ──────────────────────────────────────────────────────
const perfCompetencies: SeedCompetency[] = [
  {
    slug: "perf-core-web-vitals",
    name: "Core Web Vitals",
    moduleSlug: "perf-metrics",
    description: "LCP, INP, CLS — what they measure and their thresholds.",
    lesson: {
      bodyMarkdown:
        "**LCP** (Largest Contentful Paint, good ≤ 2.5s) measures loading; **INP** (Interaction to Next Paint, good ≤ 200ms) replaced FID and measures responsiveness; **CLS** (Cumulative Layout Shift, good ≤ 0.1) measures visual stability. Fix LCP with faster server/preload of the hero, INP with less main-thread work, CLS with reserved space for images/ads/fonts.",
      pitfallsMarkdown: "- Images without width/height → CLS.\n- Big hydration bundles → poor INP.",
    },
    units: [
      { type: "fact", front: "LCP good threshold & what it measures", back: "≤ 2.5s; time to render the largest content element in the viewport (loading)." },
      { type: "fact", front: "INP good threshold & what it replaced", back: "≤ 200ms; replaced FID; measures end-to-end interaction responsiveness." },
      { type: "fact", front: "CLS good threshold & what it measures", back: "≤ 0.1; cumulative unexpected layout shift (visual stability)." },
    ],
    exercises: explain("explain-cwv", "Explain Core Web Vitals", "Explain LCP, INP, and CLS — what each measures, its good threshold, and the top one or two fixes for each."),
  },
  {
    slug: "perf-bundle-optimization",
    name: "Bundle & Runtime Optimization",
    moduleSlug: "perf-delivery",
    description: "Code splitting, tree shaking, and reducing main-thread work.",
    lesson: {
      bodyMarkdown:
        "Ship less JS: route- and component-level code splitting, tree shaking (ESM + sideEffects), and deferring non-critical work. Runtime: virtualise long lists, memoise expensive renders, move heavy work off the main thread (Web Workers), and avoid layout thrashing. Measure with the Performance panel and a bundle analyzer before optimising.",
      pitfallsMarkdown: "- Premature memoisation.\n- One giant vendor chunk with no splitting.",
    },
    units: [
      { type: "concept", front: "What makes tree shaking work?", back: "Static ESM imports + no side effects (sideEffects:false) so the bundler can prove code is unused and drop it." },
      { type: "tradeoff", front: "When does list virtualization pay off?", back: "Long scrollable lists where most rows are offscreen; it trades DOM nodes for scroll-handler complexity." },
    ],
    exercises: explain("explain-bundle", "Explain bundle optimization", "Explain how you'd diagnose and shrink a slow-loading SPA: code splitting, tree shaking, and cutting main-thread work, and how you'd measure each."),
  },
]

export const perfTrack: SeedTrack = {
  slug: "frontend-performance",
  name: "Frontend Performance Engineering",
  kind: "mastery",
  blurb: "Core Web Vitals, profiling, bundle/runtime/network optimisation.",
  modules: [
    { slug: "perf-metrics", name: "Metrics", phase: "foundations" },
    { slug: "perf-delivery", name: "Delivery & Runtime", phase: "intermediate" },
  ],
  competencies: perfCompetencies,
}
