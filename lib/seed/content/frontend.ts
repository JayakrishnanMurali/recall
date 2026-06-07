/**
 * Frontend-depth tracks (PRD v3 §05 tracks 2–4, plus the owner-added JavaScript
 * Internals track for JS-heavy frontend rounds). The candidate is strong here,
 * so these lean on lessons + recall cards + `explain` exercises (prove from
 * memory, clipboard-graded) rather than build exercises. Authored, no AI.
 */
import type { SeedCompetency, SeedTrack } from "../shape"
import { attachResources } from "./attach-resources"
import { frontendResources } from "./frontend-resources"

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
  {
    slug: "js-prototype-chain",
    name: "Prototypal Inheritance & the Prototype Chain",
    moduleSlug: "js-objects",
    description: "Property lookup, [[Prototype]], Object.create, and class desugaring.",
    lesson: {
      bodyMarkdown:
        "Every object has an internal `[[Prototype]]` link (read via `Object.getPrototypeOf`, the legacy `__proto__`). Property reads walk this chain until found or it hits `null`; **writes** create an own property on the target, they don't mutate the prototype (except via setters). A function's `.prototype` object becomes the `[[Prototype]]` of instances made with `new`. `class` is sugar: methods live on `Class.prototype` (shared, non-enumerable), `extends` wires the two chains (instance and static), and `super` resolves up the chain. `Object.create(proto)` makes an object with a chosen prototype and no constructor ceremony.",
      pitfallsMarkdown:
        "- Confusing `.prototype` (the object given to instances) with `[[Prototype]]` (an object's own link).\n- Mutating a shared prototype at runtime (deopts + spooky action at a distance).\n- `hasOwnProperty` vs `in`: `in` walks the chain, `hasOwnProperty` does not.\n- Putting mutable state (arrays/objects) on the prototype — every instance shares one reference.",
    },
    units: [
      { type: "concept", front: "What happens on a property read that isn't an own property?", back: "The engine walks the [[Prototype]] chain (getPrototypeOf) link by link until it finds the key or reaches null, returning undefined if never found." },
      { type: "fact", front: "Difference between `obj.__proto__` / `[[Prototype]]` and `Fn.prototype`?", back: "[[Prototype]] is an object's own link to its parent. Fn.prototype is the object that becomes the [[Prototype]] of instances created via `new Fn()`." },
      { type: "tradeoff", front: "`hasOwnProperty(k)` vs `k in obj`?", back: "`in` returns true if the key exists anywhere on the prototype chain; `hasOwnProperty` only checks own (non-inherited) properties." },
      { type: "concept", front: "Where do class methods live and are they enumerable?", back: "On Class.prototype, shared across instances, and defined as non-enumerable (unlike object-literal methods)." },
    ],
    exercises: explain("explain-prototype-chain", "Explain prototypal inheritance", "Explain the prototype chain: how property lookup walks it, the difference between [[Prototype]] and a function's .prototype, how `new` and `class extends` wire it up, and why writes don't mutate the prototype."),
  },
  {
    slug: "js-promises-async",
    name: "Promises & async/await Internals",
    moduleSlug: "js-runtime",
    description: "Microtask scheduling, combinators, and async/await desugaring.",
    lesson: {
      bodyMarkdown:
        "A promise is a state machine: pending → fulfilled/rejected, settling exactly once. `.then`/`.catch`/`.finally` callbacks are **microtasks** — they run after the current synchronous code and before the next macrotask. `async` functions return a promise; each `await` suspends and schedules the continuation as a microtask once the awaited value settles (even `await 0` yields a tick). Combinators differ by failure semantics: `Promise.all` rejects fast on the first rejection (and resolves to an ordered array); `allSettled` never rejects, returning `{status, value|reason}` per input; `race` settles with the first to settle (fulfill **or** reject); `any` resolves with the first fulfillment and rejects with an `AggregateError` only if all reject.",
      pitfallsMarkdown:
        "- Forgetting that `await` always yields a microtask even on a non-promise value — ordering surprises.\n- Sequential `await`s in a loop when the work could run concurrently (use `Promise.all`).\n- Unhandled rejections from promises you never `await`/`.catch` (e.g. fire-and-forget).\n- `Promise.all` losing the other results when one rejects — use `allSettled` when partial success matters.",
    },
    units: [
      { type: "concept", front: "When do `.then` callbacks run relative to sync code and setTimeout?", back: "As microtasks: after the current synchronous stack drains, and before any setTimeout/macrotask scheduled in the same tick." },
      { type: "fact", front: "`Promise.all` vs `allSettled` vs `race` vs `any` on failure?", back: "all: rejects on first rejection. allSettled: never rejects, gives per-item status. race: settles with first to settle (fulfill OR reject). any: first fulfillment, AggregateError only if all reject." },
      { type: "concept", front: "What does `async`/`await` desugar to?", back: "An async fn returns a promise; `await x` is roughly `Promise.resolve(x).then(continuation)` — the code after await becomes a microtask scheduled when x settles." },
      { type: "tradeoff", front: "Two independent awaits in sequence — what's the cost?", back: "They run serially (latency = sum). If independent, start both and `await Promise.all([...])` to overlap (latency = max)." },
    ],
    exercises: explain("explain-promises", "Explain promises and async/await", "Explain the promise state machine, why .then/await callbacks are microtasks, how async/await desugars, and the failure semantics of all/allSettled/race/any."),
  },
  {
    slug: "js-generators-iterators",
    name: "Generators & Iterators",
    moduleSlug: "js-runtime",
    description: "The iteration protocol, lazy sequences, and two-way generator communication.",
    lesson: {
      bodyMarkdown:
        "The **iterable protocol**: an object is iterable if it has a `[Symbol.iterator]()` returning an **iterator** — an object with `next()` that yields `{ value, done }`. `for…of`, spread, and destructuring all consume this protocol. **Generators** (`function*`) are the easiest way to author iterators: `yield` pauses execution and returns a value; calling `next()` resumes it. Communication is two-way — `next(v)` makes the paused `yield` expression evaluate to `v`. Generators are lazy (values computed on demand) and can model infinite sequences. They're also the historical basis for async/await (a generator + a driver that resumes on promise resolution).",
      pitfallsMarkdown:
        "- Spreading or `Array.from`-ing an infinite generator (never terminates).\n- Assuming a generator is reusable — once exhausted it's done; call the generator function again for a fresh one.\n- Forgetting iterators are single-pass and stateful.",
    },
    units: [
      { type: "concept", front: "What makes an object iterable vs an iterator?", back: "Iterable: has [Symbol.iterator]() returning an iterator. Iterator: has next() returning {value, done}. for…of/spread consume iterables." },
      { type: "fact", front: "What does `yield` do and what does `next(v)` pass back?", back: "yield pauses the generator and emits a value; next(v) resumes it, making the paused yield expression evaluate to v (two-way communication)." },
      { type: "tradeoff", front: "Why use a generator over building an array?", back: "Laziness: values are produced on demand, enabling infinite/streamed sequences and avoiding materializing the whole collection in memory." },
    ],
  },
  {
    slug: "js-modules",
    name: "ES Modules vs CommonJS",
    moduleSlug: "js-objects",
    description: "Static vs dynamic resolution, live bindings, and tree-shaking implications.",
    lesson: {
      bodyMarkdown:
        "**ES Modules** (`import`/`export`) are statically analyzable — imports are resolved before execution, hoisted, and exports are **live bindings** (the importer sees later mutations to an exported `let`). ESM is strict-mode by default, top-level `await` is allowed, and the static structure is what enables **tree shaking**. **CommonJS** (`require`/`module.exports`) is dynamic and synchronous: `require` runs at call time, returns a **copy of the value at that moment** (no live binding), and can appear conditionally. Circular deps behave differently: ESM gives you a live (possibly temporally-dead) binding; CJS gives you whatever `exports` held when the cycle was re-entered (often a partial object).",
      pitfallsMarkdown:
        "- Expecting `require` to update like a live ESM binding — it's a snapshot.\n- Assuming named ESM imports can be destructured at runtime like an object — they're static; dynamic shapes need `import()`.\n- Mixing CJS and ESM interop incorrectly (default-export wrapping, `__esModule` flags).\n- Tree shaking failing because of CJS or side-effectful module top levels.",
    },
    units: [
      { type: "concept", front: "ESM live bindings vs CommonJS value copies?", back: "ESM imports are live references — the importer sees later changes to the exported binding. CJS require returns a snapshot of the value at require time." },
      { type: "fact", front: "Why can ESM be tree-shaken but CJS generally can't?", back: "ESM import/export is static and analyzable at build time, so bundlers prove which exports are unused. require() is dynamic, so usage can't be statically determined." },
      { type: "tradeoff", front: "When do you need dynamic `import()`?", back: "When the module specifier or whether-to-load is decided at runtime (lazy/conditional loading, code splitting). It returns a promise." },
    ],
  },
  {
    slug: "js-memory-gc",
    name: "Memory Model & Garbage Collection",
    moduleSlug: "js-objects",
    description: "Reachability, the mark-and-sweep GC, and closures as leak sources.",
    lesson: {
      bodyMarkdown:
        "JS memory is reclaimed by a **mark-and-sweep** collector: starting from **roots** (the global object, active stack frames), it marks everything reachable; the unmarked rest is swept. So an object lives as long as something reachable references it — 'leaks' are really **unintended reachability**. Common SPA culprits: closures that capture large objects and outlive their usefulness, detached DOM nodes still referenced by JS, listeners/timers/subscriptions never torn down, and unbounded caches/Maps keyed by long-lived objects. `WeakMap`/`WeakSet`/`WeakRef` hold references that **don't** prevent collection — ideal for metadata keyed by an object you don't own.",
      pitfallsMarkdown:
        "- Forgetting to remove event listeners / clear intervals → the closure and everything it captures stays alive.\n- Detached DOM: removing a node from the document but keeping a JS reference (e.g. in an array/cache).\n- Module-level caches that grow without bound.\n- Using a regular Map as a cache keyed by objects (strong refs) instead of WeakMap.",
    },
    units: [
      { type: "concept", front: "What keeps an object alive under mark-and-sweep?", back: "Reachability from a root (globals, active stack). If nothing reachable references it, it's collectible. Leaks = unintended reachability." },
      { type: "tradeoff", front: "When use a WeakMap over a Map?", back: "When keying metadata on objects you don't own/control lifetime of — WeakMap entries don't prevent the key from being collected, avoiding leaks; but it's not enumerable." },
      { type: "fact", front: "Name three classic SPA memory leaks.", back: "Un-removed event listeners/timers, detached DOM nodes still referenced in JS, and unbounded module-level caches keyed by long-lived objects." },
    ],
    exercises: explain("explain-memory-gc", "Explain JS garbage collection and leaks", "Explain how mark-and-sweep GC decides what to free, why closures and detached DOM cause leaks, and when WeakMap/WeakRef help."),
  },
  {
    slug: "js-coercion-equality",
    name: "Type Coercion & Equality",
    moduleSlug: "js-objects",
    description: "== vs ===, ToPrimitive, falsy values, and NaN/Object.is.",
    lesson: {
      bodyMarkdown:
        "`===` compares type then value with **no coercion**. `==` applies the abstract equality algorithm: same-type falls back to `===`; `null == undefined` is true (and equal to nothing else); number-vs-string coerces the string to a number; boolean operands coerce to number first; an object compared to a primitive runs `ToPrimitive` (valueOf/toString). Edge cases: `NaN !== NaN` (use `Number.isNaN` or `Object.is`), `+0 === -0` but `Object.is(+0,-0)` is false, and the falsy set is exactly `false, 0, -0, 0n, '', null, undefined, NaN`. Prefer `===`; the only commonly-blessed `==` is `x == null` to catch both null and undefined.",
      pitfallsMarkdown:
        "- `[] == ![]` is true and similar gotchas from ToPrimitive + boolean coercion.\n- Using `==` and being surprised by `'' == 0`, `'0' == false`, `[] == ''`.\n- Comparing `NaN` with `===` (always false) instead of `Number.isNaN`.\n- Forgetting `'0'`, `[]`, `{}` are all truthy.",
    },
    units: [
      { type: "fact", front: "List the falsy values exactly.", back: "false, 0, -0, 0n, '' (empty string), null, undefined, NaN. Everything else (including '0', [], {}) is truthy." },
      { type: "concept", front: "What does `==` do for number vs string, and object vs primitive?", back: "string→number for number/string comparisons; object runs ToPrimitive (valueOf then toString) when compared to a primitive. null == undefined is true and equal to nothing else." },
      { type: "fact", front: "How to correctly test for NaN?", back: "Number.isNaN(x) or Object.is(x, NaN). NaN === NaN is false. Note Object.is also distinguishes +0 from -0." },
    ],
  },
  {
    slug: "js-debounce-throttle",
    name: "Debounce & Throttle",
    moduleSlug: "js-runtime",
    description: "Rate-limiting handlers: collapse trailing bursts vs cap frequency.",
    lesson: {
      bodyMarkdown:
        "Both limit how often a function runs, but differently. **Debounce** waits until activity stops: each call resets a timer, and the function fires once after `delay` of silence — good for search-as-you-type, resize-then-recompute, autosave. **Throttle** guarantees at most one call per interval regardless of how many come in — good for scroll/mousemove/rapid-fire handlers where you want steady updates. Key variants: debounce can have a leading edge (fire immediately, then suppress); throttle has leading and trailing options to control whether the final event in a burst still fires.",
      templateCode:
        "function debounce(fn, delay) {\n  let timer\n  return function (...args) {\n    clearTimeout(timer)\n    timer = setTimeout(() => fn.apply(this, args), delay)\n  }\n}\n\nfunction throttle(fn, interval) {\n  let last = 0\n  let trailing\n  return function (...args) {\n    const now = Date.now()\n    const remaining = interval - (now - last)\n    if (remaining <= 0) {\n      clearTimeout(trailing)\n      last = now\n      fn.apply(this, args)\n    } else {\n      // ensure the final call in a burst still runs\n      clearTimeout(trailing)\n      trailing = setTimeout(() => {\n        last = Date.now()\n        fn.apply(this, args)\n      }, remaining)\n    }\n  }\n}",
      pitfallsMarkdown:
        "- Re-creating the debounced/throttled fn on every React render (new timer each time → no-op). Wrap in `useMemo`/`useRef`.\n- Losing `this`/args by not forwarding them with `apply`.\n- Forgetting to clear timers on unmount (leak / setState-after-unmount).\n- Using debounce where you needed throttle (no updates during continuous activity).",
    },
    units: [
      { type: "tradeoff", front: "Debounce vs throttle — when each?", back: "Debounce: fire once after activity stops (search input, resize, autosave). Throttle: at most once per interval during continuous activity (scroll, mousemove, drag)." },
      { type: "template", front: "Sketch a debounce.", back: "Closure over a timer; each call clearTimeout(timer) then timer = setTimeout(() => fn.apply(this,args), delay). Fires only after `delay` of silence." },
      { type: "fact", front: "Why does a React-inline debounce often do nothing?", back: "A new debounced function (and timer) is created every render, so the previous timer is orphaned and never collapses calls. Memoize it (useMemo/useRef)." },
    ],
    exercises: explain("explain-debounce-throttle", "Explain and implement debounce vs throttle", "From memory, contrast debounce and throttle (use cases + behavior), then implement both, handling `this`/args and the trailing call."),
  },
  {
    slug: "js-event-delegation",
    name: "Event Delegation",
    moduleSlug: "js-runtime",
    description: "One listener on a parent, leveraging bubbling and event.target.",
    lesson: {
      bodyMarkdown:
        "Event delegation attaches **one listener to a common ancestor** and uses **bubbling** (events propagate up from `target` through ancestors) plus `event.target` (and `closest()`) to figure out which descendant was acted on. Benefits: O(1) listeners instead of O(n), and it automatically covers elements added/removed later (great for dynamic lists). Mechanics: in the handler, use `event.target.closest('.row')` to find the relevant element, guard for nulls, and call `stopPropagation` only when you truly want to halt the bubble. Note some events don't bubble (`focus`, `blur`, `load`) — use their bubbling counterparts (`focusin`/`focusout`) or capture phase.",
      pitfallsMarkdown:
        "- Using `event.target` (the deepest hit element, maybe an inner icon) when you wanted `event.currentTarget` (the listener's element) or `closest()`.\n- Delegating non-bubbling events (focus/blur) without focusin/focusout or capture.\n- Over-broad delegation that fires for clicks you didn't intend (missing a selector guard).",
    },
    units: [
      { type: "concept", front: "What makes event delegation work?", back: "Event bubbling: an event propagates from target up through ancestors. A single ancestor listener inspects event.target/closest() to handle any descendant, including ones added later." },
      { type: "tradeoff", front: "target vs currentTarget?", back: "target = the deepest element where the event originated; currentTarget = the element the listener is attached to. Use closest() from target to find the logical row/item." },
      { type: "fact", front: "Which common events don't bubble?", back: "focus, blur, load, scroll (on most elements). Use focusin/focusout for delegated focus, or attach in the capture phase." },
    ],
  },
]

export const jsInternalsTrack: SeedTrack = {
  slug: "javascript-internals",
  name: "JavaScript Internals",
  kind: "mastery",
  blurb: "Language model under pressure: event loop, closures, this, async, modules, memory.",
  modules: [
    { slug: "js-runtime", name: "Runtime & Async", phase: "foundations" },
    { slug: "js-objects", name: "Objects, Types & Modules", phase: "foundations" },
  ],
  competencies: attachResources(jsCompetencies, frontendResources),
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
  {
    slug: "react-context-rerenders",
    name: "Context & Re-render Propagation",
    moduleSlug: "react-state",
    description: "How context updates propagate and why every consumer re-renders.",
    lesson: {
      bodyMarkdown:
        "Context isn't a performance optimization — it's a delivery mechanism. When a Provider's `value` changes (by `Object.is`), **every** consumer of that context re-renders, regardless of which slice of the value it reads; context has no selector. Two common traps: passing a fresh object/array literal as `value` each render (new identity → all consumers re-render every time the provider renders), and putting frequently-changing and rarely-changing state in one context (couples their re-renders). Fixes: memoize the `value` (`useMemo`), split into multiple contexts by update frequency, push state down/colocate, or reach for an external store with selectors (Redux/Zustand) when fine-grained subscriptions matter. Note: a consumer also re-renders if its parent re-renders for unrelated reasons — context is orthogonal to the normal top-down render.",
      pitfallsMarkdown:
        "- `<Ctx.Provider value={{ a, b }}>` — new object identity every render forces all consumers to re-render.\n- One mega-context mixing hot and cold state.\n- Believing `useContext` subscribes to only the part of the value you destructure — it doesn't; any value change re-renders the consumer.",
    },
    units: [
      { type: "concept", front: "Who re-renders when a context value changes?", back: "Every component that calls useContext on that context re-renders, regardless of which part of the value it uses — context has no selector/partial subscription." },
      { type: "fact", front: "Why does an inline object `value={{...}}` hurt?", back: "It creates a new identity each render; React compares by Object.is, sees a change, and re-renders all consumers even if the underlying data is identical." },
      { type: "tradeoff", front: "Context vs an external store (Zustand/Redux)?", back: "Context delivers a value and re-renders all consumers on change (no selectors). External stores allow selector-based subscriptions so only components reading changed slices re-render." },
    ],
    exercises: explain("explain-context-rerenders", "Explain context re-render behavior", "Explain how context propagates updates, why all consumers re-render on a value change, the inline-value pitfall, and when to split contexts or use an external store."),
  },
  {
    slug: "react-effects-lifecycle",
    name: "useEffect Lifecycle, Cleanup & Deps",
    moduleSlug: "react-state",
    description: "When effects run, cleanup timing, and the dependency array.",
    lesson: {
      bodyMarkdown:
        "`useEffect` runs **after paint**; its callback may return a **cleanup** function. The lifecycle: mount → run effect. On a dependency change → run cleanup of the **previous** effect, then run the new effect. On unmount → run the last cleanup. The dependency array tells React when to re-run: every reactive value used inside (props, state, derived functions) must be listed, or you risk stale closures reading old values. Don't lie to the linter — instead remove the dependency by moving it into the effect, wrapping with `useCallback`/`useMemo`, or using a ref for values you want to read but not react to. In React 18 StrictMode (dev), effects mount→unmount→mount once to surface missing cleanup. Effects are for **synchronizing with external systems** (subscriptions, DOM, network), not for transforming data during render (derive that inline or with useMemo).",
      pitfallsMarkdown:
        "- Missing deps → stale closures; suppressing the lint rule instead of fixing the cause.\n- No cleanup for subscriptions/timers/listeners → leaks and double-fires.\n- Effects used for pure derivation (compute during render instead).\n- An object/array/function dep recreated each render → effect runs every render.\n- Fetch race conditions: ignore the response if a newer effect has superseded it (use an `ignore`/AbortController flag in cleanup).",
    },
    units: [
      { type: "concept", front: "Exact order when a dependency changes?", back: "Cleanup of the previous effect runs first, then the new effect runs. On unmount only the last cleanup runs. Effects run after paint." },
      { type: "fact", front: "What belongs in the dependency array?", back: "Every reactive value referenced in the effect (props, state, context-derived values, functions). Omitting them causes stale reads." },
      { type: "tradeoff", front: "When is useEffect the wrong tool?", back: "For data you can derive during render (compute inline / useMemo) and for handling user events (do it in the handler). Effects are for syncing with external systems." },
      { type: "concept", front: "How to fix a fetch race in an effect?", back: "Capture a local `let ignore=false`; in cleanup set ignore=true (or abort); only apply the response if !ignore. Prevents an older request overwriting newer state." },
    ],
    exercises: explain("explain-effects", "Explain the useEffect lifecycle", "Explain when effects and their cleanup run across mount/update/unmount, what belongs in the deps array, why missing deps cause stale closures, and how to avoid fetch race conditions."),
  },
  {
    slug: "react-memoization",
    name: "useMemo / useCallback / React.memo",
    moduleSlug: "react-performance",
    description: "When memoization actually prevents work — and when it's just overhead.",
    lesson: {
      bodyMarkdown:
        "Three tools, one idea — skip work when inputs are referentially unchanged. `React.memo` wraps a component to skip its re-render when props are shallow-equal. `useMemo` caches a computed value; `useCallback` caches a function identity. They only help when (a) the work or subtree is genuinely expensive, or (b) a referentially-stable prop is needed to make a downstream `React.memo`/effect/dependency actually hold. Memoization itself costs memory + comparison, and it's defeated the moment any prop changes identity — so `useCallback` is pointless if the child isn't memoized, and `React.memo` is pointless if you pass it fresh objects/children each render. Profile first: most re-renders are cheap, and the common real wins are virtualization, state colocation, and not re-rendering huge subtrees — not sprinkling memo everywhere. (React Compiler aims to automate much of this.)",
      pitfallsMarkdown:
        "- `useCallback`/`useMemo` whose own deps change every render → caching nothing, pure overhead.\n- `React.memo` defeated by an inline object/array/children prop with new identity each render.\n- Memoizing trivially cheap computations.\n- Relying on memo for correctness (it's an optimization React may discard) rather than just performance.",
    },
    units: [
      { type: "tradeoff", front: "When does useCallback actually help?", back: "Only when the stable identity is consumed by something that compares it — a React.memo child, an effect/memo dependency. Alone, it's overhead." },
      { type: "concept", front: "What defeats React.memo?", back: "Any prop with a new identity each render (inline objects/arrays/functions, fresh children). Shallow comparison sees a change and re-renders anyway." },
      { type: "fact", front: "What does React.memo compare by default?", back: "A shallow equality check of props. You can pass a custom comparator as the second argument." },
      { type: "tradeoff", front: "Cheaper wins than memo sprinkling?", back: "State colocation (move state down so fewer components re-render), list virtualization, splitting components, and avoiding unstable props — profile before memoizing." },
    ],
    exercises: explain("explain-memoization", "Explain React memoization", "Explain what React.memo, useMemo, and useCallback each do, the exact conditions under which they help vs add overhead, and what defeats them."),
  },
  {
    slug: "react-refs-portals",
    name: "Refs, forwardRef & Portals",
    moduleSlug: "react-advanced",
    description: "Escape hatches: imperative handles, ref forwarding, and rendering elsewhere.",
    lesson: {
      bodyMarkdown:
        "`useRef` is a mutable box (`.current`) that persists across renders and **doesn't trigger re-render** when mutated — use it for DOM nodes, timer IDs, previous values, and 'read but don't react' data. Ref callbacks let you run logic when a node attaches/detaches. **`forwardRef`** passes a ref through a component to a child DOM node (since refs aren't normal props); pair with `useImperativeHandle` to expose a curated imperative API (`focus()`, `scrollTo()`) instead of the raw node. **Portals** (`createPortal(children, domNode)`) render children into a different DOM subtree (e.g. `document.body`) to escape `overflow:hidden`/`z-index`/stacking contexts — common for modals, tooltips, toasts — while keeping them in the React tree, so context and event **bubbling follow the React tree, not the DOM tree**. (React 19 lets you pass `ref` as a regular prop, reducing the need for forwardRef.)",
      pitfallsMarkdown:
        "- Reading `ref.current` during render and expecting it to be set (it's null until commit).\n- Mutating a ref to drive UI and expecting a re-render (it won't).\n- Forgetting portal events still bubble through the React parent (can surprise outside-click handlers).\n- Overusing imperative handles where declarative props would do.",
    },
    units: [
      { type: "concept", front: "useRef vs useState?", back: "useRef stores a mutable value that survives renders but does NOT cause a re-render when changed; useState triggers a re-render. Use refs for DOM nodes, timers, and read-don't-react values." },
      { type: "fact", front: "Why is forwardRef needed?", back: "Refs aren't passed as normal props; forwardRef lets a component receive a parent's ref and attach it to an inner DOM node. useImperativeHandle curates the exposed API." },
      { type: "tradeoff", front: "What problem do portals solve, and what surprises people?", back: "They render into a different DOM subtree to escape overflow/z-index/stacking issues (modals/tooltips). Surprise: events still bubble up the React tree, not the DOM location." },
    ],
  },
  {
    slug: "react-suspense-transitions",
    name: "Suspense, Concurrent Rendering & Transitions",
    moduleSlug: "react-advanced",
    description: "Interruptible rendering, suspending, and prioritizing urgent updates.",
    lesson: {
      bodyMarkdown:
        "React 18's concurrent renderer can **interrupt, pause, and resume** rendering so urgent updates (typing) aren't blocked by expensive ones. **Suspense** lets a subtree 'wait' for something (lazy code via `React.lazy`, or data from a Suspense-enabled source) by showing a `fallback` until it's ready, and composes with streaming SSR. **Transitions** mark updates as non-urgent: `startTransition(() => setState(...))` (or `useTransition` for an `isPending` flag) lets React keep the current UI interactive and render the heavy update in the background, interrupting it if a more urgent update arrives. `useDeferredValue` is the value-level analog — render the UI with a lagging copy of a fast-changing value. The mental model: separate **urgent** (must feel instant) from **transition** (can lag/be interrupted) updates.",
      pitfallsMarkdown:
        "- Putting side effects in render and being bitten when render is interrupted/restarted.\n- Expecting transitions to make work faster — they reprioritize, not speed up; the heavy work still happens.\n- Suspense fallbacks flashing for fast loads (consider keeping previous UI with transitions / `useDeferredValue`).\n- Tearing: reading external mutable state during concurrent render without `useSyncExternalStore`.",
    },
    units: [
      { type: "concept", front: "What does concurrent rendering enable?", back: "Interruptible, prioritized rendering: React can pause a low-priority render to handle an urgent update (like keystrokes), then resume or discard the work." },
      { type: "tradeoff", front: "startTransition / useTransition — what does it actually do?", back: "Marks a state update as non-urgent so React keeps the UI responsive and renders it in the background (with isPending). It reprioritizes work — it doesn't make the work itself faster." },
      { type: "fact", front: "What is Suspense for?", back: "Declaratively showing a fallback while a subtree 'waits' for code (React.lazy) or data, composing with streaming SSR. The component suspends; the nearest Suspense boundary shows fallback." },
      { type: "fact", front: "useDeferredValue vs useTransition?", back: "useTransition wraps the state-setting update; useDeferredValue takes a value and returns a lagging copy so heavy UI renders against the deferred value while the input stays snappy." },
    ],
    exercises: explain("explain-concurrent", "Explain Suspense and concurrent features", "Explain concurrent rendering, what Suspense does, how transitions (startTransition/useTransition) and useDeferredValue prioritize updates, and the urgent-vs-transition mental model."),
  },
  {
    slug: "react-error-boundaries",
    name: "Error Boundaries",
    moduleSlug: "react-advanced",
    description: "Catching render errors, what they cover, and what they miss.",
    lesson: {
      bodyMarkdown:
        "An error boundary is a component (currently class-only, via `getDerivedStateFromError` and `componentDidCatch`) that catches JS errors thrown **during render, in lifecycle methods, and in constructors of its subtree**, renders a fallback UI, and logs the error. It does **not** catch errors in event handlers (use try/catch there), async code (promise rejections/`setTimeout`), SSR, or errors thrown in the boundary itself. Place boundaries strategically: a top-level one to avoid a white screen, plus granular ones around independent widgets so one failing panel doesn't take down the page. They pair naturally with Suspense (boundary catches errors, Suspense catches loading). Libraries like `react-error-boundary` add reset/retry ergonomics.",
      pitfallsMarkdown:
        "- Expecting boundaries to catch event-handler or async errors — they don't.\n- A single root boundary so any error blanks the whole app.\n- Not resetting boundary state, leaving users stuck on the fallback after the cause is fixed.\n- Throwing during render in the boundary's own fallback.",
    },
    units: [
      { type: "concept", front: "What errors do error boundaries catch — and not catch?", back: "Catch: render, lifecycle, and child constructor errors in the subtree. Not catch: event handlers, async (promises/timeouts), SSR, and errors in the boundary itself." },
      { type: "fact", front: "Which APIs implement an error boundary?", back: "A class component with static getDerivedStateFromError (to render fallback) and/or componentDidCatch (to log). No hook equivalent yet." },
      { type: "tradeoff", front: "One root boundary vs several granular ones?", back: "Root prevents a full white screen; granular boundaries isolate failures so one broken widget doesn't crash the whole UI. Usually use both." },
    ],
  },
  {
    slug: "react-controlled-uncontrolled",
    name: "Controlled vs Uncontrolled & Key Remounting",
    moduleSlug: "react-state",
    description: "Who owns form state, and using `key` to force a fresh component.",
    lesson: {
      bodyMarkdown:
        "A **controlled** input drives its value from React state (`value` + `onChange`) — React is the single source of truth, enabling validation, formatting, and conditional disabling, at the cost of a render per keystroke. An **uncontrolled** input lets the DOM own its value; you read it via a ref or on submit (`defaultValue` sets the initial). Don't switch a field between the two (React warns). Separately, **`key` as a remount tool**: changing a component's `key` makes React unmount the old instance and mount a fresh one, resetting all its state and re-running mount effects — the idiomatic way to reset a form when an `id` changes, instead of syncing props to state in an effect. Prefer deriving state from props during render; reach for `key` reset when you genuinely need a clean slate.",
      pitfallsMarkdown:
        "- Switching an input between controlled and uncontrolled (undefined → defined value) → React warning + lost cursor behavior.\n- Mirroring props into state with an effect to 'reset' — usually a `key` change is cleaner.\n- Using array index as `key` and being surprised state sticks to the wrong row on reorder.\n- Reusing the same `key` across genuinely different components, preventing intended remounts.",
    },
    units: [
      { type: "tradeoff", front: "Controlled vs uncontrolled inputs?", back: "Controlled: value from React state (source of truth, easy validation/formatting, render per keystroke). Uncontrolled: DOM owns value, read via ref/defaultValue — less code, less control." },
      { type: "concept", front: "What does changing a component's `key` do?", back: "React treats it as a different element: it unmounts the old instance (resetting state, running cleanup) and mounts a fresh one. The idiomatic 'reset this subtree' lever." },
      { type: "fact", front: "Idiomatic way to reset a form when the selected id changes?", back: "Set key={id} on the form component so it remounts fresh, rather than syncing the id into state via useEffect." },
    ],
    exercises: explain("explain-controlled-key", "Explain controlled inputs and key remounting", "Explain controlled vs uncontrolled inputs and their tradeoffs, then explain how changing a component's key forces a remount and when that's the right reset strategy."),
  },
]

export const reactInternalsTrack: SeedTrack = {
  slug: "react-internals",
  name: "React Internals",
  kind: "mastery",
  blurb: "Reconciliation, fibers, hooks, render/commit, context, concurrency, performance.",
  modules: [
    { slug: "react-rendering", name: "Rendering Model", phase: "foundations" },
    { slug: "react-state", name: "State & Hooks", phase: "intermediate" },
    { slug: "react-performance", name: "Render Performance", phase: "intermediate" },
    { slug: "react-advanced", name: "Advanced & Concurrent", phase: "advanced" },
  ],
  competencies: attachResources(reactCompetencies, frontendResources),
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
  {
    slug: "browser-event-loop",
    name: "The Browser Event Loop: rAF, Microtasks & Tasks",
    moduleSlug: "browser-paint",
    description: "Where requestAnimationFrame, promises, and timers sit relative to rendering.",
    lesson: {
      bodyMarkdown:
        "The browser loop per iteration: run **one macrotask** (a timer callback, an event, network callback), then **fully drain microtasks** (promise callbacks, `queueMicrotask`, `MutationObserver`), then — if it's time to paint (~60Hz) — run the **rendering steps**: `requestAnimationFrame` callbacks → style → layout → `ResizeObserver`/`IntersectionObserver` → paint. So microtasks run between every macrotask and before rendering, while `rAF` runs right **before** the browser paints — making it the correct place to schedule visual updates (batched, throttled when the tab is hidden). `requestIdleCallback` runs deferred, low-priority work when the main thread is idle. Key ordering: a `Promise.then` scheduled in a click handler runs before the next paint; a `setTimeout(0)` runs in a later macrotask, possibly after a paint.",
      pitfallsMarkdown:
        "- Doing layout-reading + DOM-writing repeatedly in a `scroll`/`resize` handler → layout thrashing; batch reads then writes, or use rAF.\n- Using `setTimeout` for animation instead of `requestAnimationFrame` (drifts, runs while tab hidden).\n- Starving rendering with a microtask that re-queues itself (no paint ever happens).\n- Long synchronous tasks blocking the loop → janky input (INP).",
    },
    units: [
      { type: "concept", front: "Order within one loop iteration: task, microtasks, rAF, paint?", back: "One macrotask → drain all microtasks → (if due) requestAnimationFrame callbacks → style/layout → paint. Microtasks run between every task and before rendering." },
      { type: "tradeoff", front: "requestAnimationFrame vs setTimeout for animation?", back: "rAF fires right before paint, syncs to the display refresh, batches, and pauses on hidden tabs. setTimeout drifts and can run between/over paints. Use rAF for visual updates." },
      { type: "fact", front: "What is requestIdleCallback for?", back: "Scheduling low-priority, non-urgent work during idle periods of the main thread, with a deadline; yields back so it doesn't block rendering or input." },
    ],
    exercises: explain("explain-browser-loop", "Explain the browser event loop and rendering", "Explain one iteration of the browser event loop: task → microtasks → rAF → style/layout → paint, and where setTimeout, promises, and requestAnimationFrame each fit."),
  },
  {
    slug: "browser-storage",
    name: "Client Storage: Cookies, Web Storage & IndexedDB",
    moduleSlug: "browser-network",
    description: "Choosing among cookies, localStorage, sessionStorage, and IndexedDB.",
    lesson: {
      bodyMarkdown:
        "Each store has a distinct profile. **Cookies** (~4KB) are sent with every matching request automatically — the only option that reaches the server; control with `HttpOnly` (no JS access, blunts XSS theft), `Secure`, `SameSite`, `Domain/Path`, and expiry. **localStorage** (~5–10MB, synchronous, string-only, persists until cleared) and **sessionStorage** (same API, scoped to the tab/session) are JS-only, same-origin, and **block the main thread** — never store large or hot data there, and never put secrets/tokens (readable by any XSS). **IndexedDB** is an asynchronous, transactional, structured key-value/object store with large quota and indexes — the right tool for offline data, caches, and big blobs. The **Cache API** (with Service Workers) stores Request/Response pairs for offline/PWA. Rule of thumb: server needs it → cookie; small synchronous client flag → web storage; large/structured/offline → IndexedDB.",
      pitfallsMarkdown:
        "- Storing auth tokens in localStorage (any XSS can exfiltrate them); prefer HttpOnly cookies.\n- Treating localStorage as free — it's synchronous and blocks the main thread; large reads/writes cause jank.\n- Forgetting web storage is string-only (JSON.stringify) and can throw on quota exceeded / private mode.\n- Using cookies for bulk data (sent on every request → bloats every header).",
    },
    units: [
      { type: "tradeoff", front: "Cookie vs localStorage vs IndexedDB — pick by need.", back: "Cookie: small, auto-sent to server, HttpOnly for auth. localStorage/sessionStorage: ~5-10MB, sync, string, JS-only (no secrets). IndexedDB: large, async, structured/indexed, offline." },
      { type: "fact", front: "Why store auth tokens in an HttpOnly cookie over localStorage?", back: "HttpOnly cookies are invisible to JavaScript, so XSS can't read/exfiltrate them. localStorage is fully readable by any script on the page." },
      { type: "concept", front: "Performance gotcha with localStorage?", back: "It's synchronous and blocks the main thread; large or frequent access causes jank. Use IndexedDB (async) for anything sizable." },
      { type: "fact", front: "localStorage vs sessionStorage lifetime/scope?", back: "localStorage persists until explicitly cleared and is shared across tabs of the origin; sessionStorage is per-tab and cleared when the tab closes." },
    ],
    exercises: explain("explain-storage", "Explain client storage tradeoffs", "Compare cookies, localStorage, sessionStorage, and IndexedDB by size, sync/async, server-reachability, and security, and explain where auth tokens should live and why."),
  },
  {
    slug: "browser-web-security",
    name: "Web Security: CORS, CSP, XSS, CSRF & SameSite",
    moduleSlug: "browser-security",
    description: "The same-origin model and the defenses layered on top of it.",
    lesson: {
      bodyMarkdown:
        "The **same-origin policy** isolates documents by (scheme, host, port). **CORS** is a server-controlled relaxation: the browser sends the request (and a **preflight** `OPTIONS` for non-simple ones) and only exposes the response to JS if the server returns matching `Access-Control-Allow-Origin` headers — CORS protects *reading cross-origin responses*, it isn't a server-side authz mechanism. **XSS** (injecting script that runs in your origin) is the heavyweight threat: defend by escaping/encoding output, treating all input as untrusted, avoiding `innerHTML`/`dangerouslySetInnerHTML`, and deploying a **CSP** (`Content-Security-Policy`) that whitelists script sources and blocks inline script — defense-in-depth against XSS. **CSRF** abuses the browser auto-attaching cookies to forge state-changing requests from another site; defend with `SameSite=Lax/Strict` cookies, anti-CSRF tokens, and checking Origin/Referer. **Clickjacking** is mitigated with `X-Frame-Options`/CSP `frame-ancestors`.",
      pitfallsMarkdown:
        "- Thinking CORS secures your API — it only governs whether *browser JS* may read the response; a server still needs authz.\n- `Access-Control-Allow-Origin: *` combined with credentials (disallowed) or reflecting Origin blindly.\n- Trusting client input / using innerHTML with user data → XSS.\n- Cookie-based auth without SameSite or CSRF tokens → CSRF.\n- A CSP with `unsafe-inline`/`unsafe-eval` that defeats its own purpose.",
    },
    units: [
      { type: "concept", front: "What does CORS actually protect, and what triggers a preflight?", back: "It controls whether browser JS may READ a cross-origin response (via Access-Control-Allow-* headers). Non-simple requests (custom headers, methods like PUT/DELETE, certain content-types) trigger an OPTIONS preflight. It is not server authz." },
      { type: "concept", front: "XSS vs CSRF — what's the difference and defenses?", back: "XSS: attacker runs script in your origin — defend with output encoding, no innerHTML of untrusted data, and CSP. CSRF: attacker forges authenticated requests using auto-sent cookies — defend with SameSite cookies, CSRF tokens, Origin checks." },
      { type: "fact", front: "What does SameSite do?", back: "Controls when cookies are sent on cross-site requests. Strict: never cross-site. Lax (default): only on top-level safe navigations. None (requires Secure): always. Lax/Strict mitigate CSRF." },
      { type: "tradeoff", front: "Why is CSP defense-in-depth and not a silver bullet?", back: "CSP restricts which sources can load/execute scripts, limiting XSS impact even if injection occurs — but it complements, not replaces, output encoding/input handling, and `unsafe-inline` undermines it." },
    ],
    exercises: explain("explain-web-security", "Explain core web security", "Explain the same-origin policy, what CORS protects (and preflight), how XSS and CSRF differ and their defenses (CSP, SameSite, tokens), and why each defense is layered."),
  },
  {
    slug: "browser-web-workers",
    name: "Web Workers & the Main Thread",
    moduleSlug: "browser-security",
    description: "Offloading CPU work, message passing, and what workers can't touch.",
    lesson: {
      bodyMarkdown:
        "JS on a page runs on a single **main thread** shared with layout, paint, and input handling — so a long synchronous task freezes the UI and tanks INP. **Web Workers** run script on a separate thread: they have no DOM/`window` access, communicate via `postMessage`/`onmessage`, and arguments are **structured-cloned** (copied) unless you use **Transferables** (e.g. `ArrayBuffer`) which move ownership with zero copy, or `SharedArrayBuffer` for true shared memory (gated behind cross-origin isolation). Use them for CPU-bound work: parsing/encoding, image/data processing, crypto, diffing large datasets. **Service Workers** are a special worker acting as a network proxy for caching/offline/push (not for heavy compute). Rule: keep the main thread for UI; ship CPU-bound work to a worker, or chunk/yield it.",
      pitfallsMarkdown:
        "- Trying to touch the DOM or `document` inside a worker (not available).\n- Forgetting structured clone *copies* large payloads (cost + memory) — use Transferables to move buffers.\n- Spinning up a worker per task instead of pooling/reusing (startup + messaging overhead).\n- Confusing Service Workers (network proxy/offline) with Web Workers (compute).",
    },
    units: [
      { type: "concept", front: "Why offload to a Web Worker, and what can't it do?", back: "It runs on a separate thread so CPU-bound work doesn't block the main thread (UI/input). It has no DOM/window access and communicates only via postMessage." },
      { type: "tradeoff", front: "Structured clone vs Transferable in postMessage?", back: "Structured clone copies the data (cost grows with size). Transferables (e.g. ArrayBuffer) move ownership with zero copy — fast, but the sender loses access. Use transfer for large buffers." },
      { type: "fact", front: "Web Worker vs Service Worker?", back: "Web Worker: background thread for computation. Service Worker: a network proxy intercepting fetches for caching/offline/push — not meant for heavy CPU work." },
    ],
    exercises: explain("explain-web-workers", "Explain Web Workers and the main thread", "Explain why the single main thread causes UI jank, what Web Workers offload and their constraints, structured clone vs Transferables, and how Service Workers differ."),
  },
  {
    slug: "browser-dom-events",
    name: "DOM Events: Capture, Bubble & Propagation",
    moduleSlug: "browser-paint",
    description: "The three event phases and controlling propagation and defaults.",
    lesson: {
      bodyMarkdown:
        "A dispatched DOM event travels in three phases: **capture** (window → down to the target), **target**, then **bubble** (target → up to window). Listeners run in the bubble phase by default; pass `{ capture: true }` (or the legacy third arg) to run during capture — useful to intercept before descendants. `event.stopPropagation()` halts further travel up/down (but other listeners on the same node still fire unless you use `stopImmediatePropagation`); `event.preventDefault()` cancels the browser's default action (link nav, form submit) without stopping propagation — they're independent. `target` is where it originated, `currentTarget` is the node whose listener is running. Modern niceties: `{ once: true }`, `{ passive: true }` (promises not to `preventDefault`, letting the browser scroll without waiting — key for smooth touch/scroll), and `{ signal }` to remove via AbortController.",
      pitfallsMarkdown:
        "- Confusing `stopPropagation` (stops travel) with `preventDefault` (stops default action) — they do different things.\n- Calling `preventDefault` in a `passive: true` listener (ignored + console warning).\n- Heavy work in non-passive `scroll`/`touchmove` listeners blocking scroll.\n- Forgetting to remove listeners (leaks) — use `{ once }` or AbortController `signal`.",
    },
    units: [
      { type: "concept", front: "The three event phases, and where listeners run by default?", back: "Capture (top→target), target, bubble (target→top). Listeners run in the bubble phase unless added with { capture: true }." },
      { type: "tradeoff", front: "stopPropagation vs preventDefault vs stopImmediatePropagation?", back: "stopPropagation: halt travel to other nodes. preventDefault: cancel the browser's default action only. stopImmediatePropagation: also stop other listeners on the same node. They're independent." },
      { type: "fact", front: "What does a passive event listener promise, and why does it matter?", back: "{ passive: true } promises not to call preventDefault, so the browser can start scrolling immediately without waiting on the handler — crucial for smooth scroll/touch performance." },
    ],
  },
  {
    slug: "browser-accessibility",
    name: "Accessibility Fundamentals",
    moduleSlug: "browser-paint",
    description: "The accessibility tree, semantics vs ARIA, keyboard and focus management.",
    lesson: {
      bodyMarkdown:
        "Browsers build an **accessibility tree** from the DOM — a parallel structure exposing role, name, state, and value to assistive tech (screen readers, etc.). The first rule of ARIA is **don't use ARIA**: native elements (`<button>`, `<a href>`, `<input>`, `<nav>`, headings) come with correct roles, keyboard behavior, and focus for free; reach for ARIA only to fill gaps (e.g. `aria-label`, `aria-expanded`, `role` on custom widgets), and a wrong ARIA role is worse than none. **Keyboard access**: everything interactive must be reachable and operable by keyboard, in a logical tab order; use native controls or add `tabindex=0`, Enter/Space handlers, and visible focus styles (never `outline: none` without a replacement). **Focus management** matters for SPAs/modals: trap focus inside a dialog, restore it to the trigger on close, and move focus to new content on route changes. Also: sufficient color contrast, labels tied to inputs, and an accessible name for every control.",
      pitfallsMarkdown:
        "- Clickable `<div>`/`<span>` instead of `<button>` — no keyboard, role, or focus.\n- Removing focus outlines without a visible replacement.\n- Modals that don't trap focus or restore it on close.\n- Slapping incorrect ARIA roles on elements (worse than no ARIA).\n- Conveying state with color alone (fails contrast / colorblind users).",
    },
    units: [
      { type: "concept", front: "What is the accessibility tree?", back: "A browser-built structure derived from the DOM that exposes each element's role, name, state, and value to assistive technologies — what screen readers actually consume." },
      { type: "fact", front: "What's the first rule of ARIA?", back: "Don't use ARIA if a native HTML element does the job — native elements bring correct roles, states, focus, and keyboard behavior. A wrong ARIA role is worse than none." },
      { type: "tradeoff", front: "What does focus management require in a modal?", back: "Trap focus within the dialog, send focus to it on open, restore focus to the triggering element on close, and ensure Esc/closeable. Plus visible focus indicators." },
      { type: "fact", front: "Why is a clickable <div> an accessibility bug?", back: "It isn't keyboard-focusable or operable, has no button role, and isn't announced as actionable. A <button> provides focus, Enter/Space, and the correct role for free." },
    ],
    exercises: explain("explain-a11y", "Explain accessibility fundamentals", "Explain the accessibility tree, why native semantics beat ARIA, the keyboard/focus requirements for interactive widgets and modals, and the most common a11y mistakes."),
  },
]

export const browserInternalsTrack: SeedTrack = {
  slug: "browser-internals",
  name: "Browser Internals",
  kind: "mastery",
  blurb: "Event loop, rendering pipeline, network, storage, security, a11y, workers.",
  modules: [
    { slug: "browser-paint", name: "Rendering, Events & A11y", phase: "foundations" },
    { slug: "browser-network", name: "Network, Caching & Storage", phase: "intermediate" },
    { slug: "browser-security", name: "Security & Threading", phase: "advanced" },
  ],
  competencies: attachResources(browserCompetencies, frontendResources),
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
  {
    slug: "perf-reflow-repaint",
    name: "Reflow, Repaint & Composite",
    moduleSlug: "perf-runtime",
    description: "The cost hierarchy of style changes and avoiding layout thrashing.",
    lesson: {
      bodyMarkdown:
        "Style changes cost different amounts depending on how far down the pipeline they reach. **Reflow (layout)** recomputes geometry and is the most expensive — triggered by changing size/position/`width`/`top`/font, adding/removing nodes, or **reading** layout properties (`offsetWidth`, `getBoundingClientRect`, `scrollTop`, `getComputedStyle`) which force a synchronous flush. **Repaint** redraws pixels without re-layout (color, `background`, `visibility`). **Composite-only** changes (`transform`, `opacity`) skip layout and paint entirely, running on the GPU/compositor — the cheapest, and why those are the properties to animate. **Layout thrashing** is the killer: interleaving reads and writes in a loop forces repeated synchronous reflows. Fix it by **batching all reads, then all writes** (or using `requestAnimationFrame`/`IntersectionObserver`). Promote a layer with `will-change`/`transform` sparingly — each layer costs GPU memory.",
      pitfallsMarkdown:
        "- Read-write-read-write in a loop (`el.style.height = el.offsetHeight + 1` per item) → forced synchronous layout each iteration.\n- Animating `width`/`height`/`top`/`left`/`margin` instead of `transform`.\n- Overusing `will-change` → layer explosion and memory pressure.\n- Reading layout right after a write expecting the old value (you trigger a sync reflow).",
    },
    units: [
      { type: "concept", front: "Cost order: reflow vs repaint vs composite?", back: "Reflow (layout/geometry) is most expensive → repaint (pixels, no geometry) → composite (transform/opacity on GPU) is cheapest. Animate transform/opacity to stay composite-only." },
      { type: "concept", front: "What is layout thrashing and how do you fix it?", back: "Interleaving DOM reads (offsetWidth/getBoundingClientRect) and writes forces repeated synchronous reflows. Fix: batch all reads first, then all writes (read/write phases, or rAF)." },
      { type: "fact", front: "Name properties that force a synchronous layout when read.", back: "offsetTop/Width/Height, clientWidth/Height, scrollTop/Height, getBoundingClientRect(), getComputedStyle() — reading them flushes pending layout." },
    ],
    exercises: explain("explain-reflow", "Explain reflow vs repaint vs composite", "Explain the cost hierarchy of reflow, repaint, and composite, which properties trigger each, what layout thrashing is, and how to batch reads/writes to avoid it."),
  },
  {
    slug: "perf-network-optimization",
    name: "Network Optimization",
    moduleSlug: "perf-delivery",
    description: "CDNs, HTTP/2 & HTTP/3, and resource hints (preload/prefetch/preconnect).",
    lesson: {
      bodyMarkdown:
        "Latency, not just bandwidth, dominates page load. **CDNs** cut latency by serving from edge nodes near the user and absorbing load. **HTTP/2** multiplexes many requests over one connection (killing the head-of-line blocking that forced domain sharding and concatenation hacks) and adds header compression; **HTTP/3** runs over **QUIC/UDP**, eliminating TCP head-of-line blocking and enabling faster (0-RTT) connection setup, especially on lossy/mobile networks. **Resource hints** shape discovery: `preconnect` warms up DNS/TCP/TLS to a critical third-party origin; `dns-prefetch` is the lighter just-resolve-DNS variant; `preload` fetches a resource needed for the *current* page early at high priority (late-discovered fonts, the LCP image); `prefetch` grabs resources for a *likely next* navigation at low priority. Also: compress (Brotli/gzip), set long cache lifetimes on hashed assets, and minimize the critical request chain depth.",
      pitfallsMarkdown:
        "- Over-preloading (everything 'high priority' = nothing is) or preloading unused resources, wasting bandwidth.\n- Still domain-sharding/concatenating under HTTP/2 (counterproductive — defeats caching and multiplexing).\n- Forgetting `crossorigin` on a `preload` for fonts (causes a double fetch).\n- Long cache TTLs on un-hashed/HTML resources → stale content.",
    },
    units: [
      { type: "concept", front: "HTTP/2 vs HTTP/3 — the key wins?", back: "HTTP/2: multiplexing over one connection + header compression (ends domain sharding). HTTP/3: runs on QUIC/UDP, removing TCP head-of-line blocking and enabling 0-RTT setup — better on lossy/mobile links." },
      { type: "tradeoff", front: "preload vs prefetch vs preconnect?", back: "preload: high-priority fetch of a resource needed NOW (LCP image, late font). prefetch: low-priority fetch for a LIKELY next page. preconnect: warm DNS/TCP/TLS to a critical third-party origin." },
      { type: "fact", front: "Why does a CDN improve performance beyond caching?", back: "It serves assets from edge nodes physically near the user, cutting round-trip latency, and offloads origin traffic; many also terminate TLS and apply compression at the edge." },
    ],
    exercises: explain("explain-network-opt", "Explain network optimization", "Explain how CDNs, HTTP/2 vs HTTP/3, and resource hints (preconnect/preload/prefetch) each improve load performance, and the pitfalls of over-preloading."),
  },
  {
    slug: "perf-image-optimization",
    name: "Image Optimization",
    moduleSlug: "perf-delivery",
    description: "Formats, responsive images, lazy loading, and protecting CLS/LCP.",
    lesson: {
      bodyMarkdown:
        "Images are usually the biggest bytes on a page and the most common LCP element. **Formats**: prefer **AVIF** (best compression) then **WebP**, falling back to JPEG/PNG; use SVG for icons/line art. **Responsive images**: `srcset` + `sizes` let the browser pick the right resolution per viewport/DPR (and `<picture>` for art direction or format fallbacks) so phones don't download desktop-sized images. **Lazy-load** offscreen images with `loading=lazy` to defer their bytes — but **never lazy-load the LCP/hero image** (it delays the very metric you care about; `fetchpriority=high` or preload it instead). **Always set `width`/`height` (or `aspect-ratio`)** so the browser reserves space and avoids CLS. Plus: serve appropriately sized assets from an image CDN, and compress aggressively.",
      pitfallsMarkdown:
        "- Lazy-loading the above-the-fold LCP image → worse LCP.\n- No width/height/aspect-ratio → layout shift (CLS) when the image loads.\n- Shipping one huge image to all devices instead of `srcset`/`sizes`.\n- Using PNG for photos (huge) or sticking to JPEG when AVIF/WebP would halve the bytes.",
    },
    units: [
      { type: "fact", front: "Format preference order for photos?", back: "AVIF (best) → WebP → JPEG fallback; PNG only when lossless/transparency needed; SVG for icons/line art. Serve via <picture> or content negotiation." },
      { type: "tradeoff", front: "When NOT to lazy-load an image?", back: "The LCP/above-the-fold hero — lazy-loading delays it and hurts LCP. Instead preload it or set fetchpriority='high'. Lazy-load only offscreen images." },
      { type: "concept", front: "How do width/height (or aspect-ratio) help performance?", back: "They let the browser reserve the layout box before the image loads, preventing the content jump that causes Cumulative Layout Shift (CLS)." },
      { type: "fact", front: "What do srcset and sizes do?", back: "srcset lists image candidates at different resolutions; sizes tells the browser the rendered width per breakpoint, so it picks the smallest sufficient image for the viewport/DPR." },
    ],
    exercises: explain("explain-image-opt", "Explain image optimization", "Explain modern image formats, responsive images (srcset/sizes/picture), when to lazy-load vs preload, and how dimensions protect CLS and LCP."),
  },
  {
    slug: "perf-profiling-long-tasks",
    name: "Runtime Profiling & Long Tasks",
    moduleSlug: "perf-runtime",
    description: "Diagnosing main-thread work, long tasks, and improving INP.",
    lesson: {
      bodyMarkdown:
        "Responsiveness problems are almost always **main-thread time**. A **long task** is any task that blocks the main thread for **>50ms**; while it runs, the page can't respond to input — the root cause of poor **INP** and jank. Diagnose with the DevTools **Performance** panel (flame chart of tasks, scripting vs layout vs paint, long-task markers), the Performance Monitor, and field data via the Long Animation Frames / `PerformanceObserver` APIs. Fixes: **break up long tasks** (chunk work and `yield` to the event loop with `setTimeout`/`scheduler.yield`/`postTask`, or `requestIdleCallback` for non-urgent work), move CPU-bound work to a **Web Worker**, debounce/throttle expensive handlers, virtualize large lists, and avoid forced synchronous layout. Measure before and after — optimize the tasks the flame chart shows are hot, not what you guess.",
      pitfallsMarkdown:
        "- Optimizing by intuition instead of profiling the flame chart first.\n- One monolithic synchronous task (e.g. processing a big array) blocking input for hundreds of ms.\n- Heavy work in input/scroll handlers run synchronously every event.\n- Confusing total JS size with execution cost — parse/compile/execute time is what blocks the thread.",
    },
    units: [
      { type: "fact", front: "What is a 'long task' and why does it matter?", back: "Any task occupying the main thread for >50ms. While it runs the page can't respond to input, directly hurting INP and causing jank." },
      { type: "concept", front: "How do you break up a long task?", back: "Chunk the work and yield to the event loop between chunks (scheduler.yield/postTask, setTimeout, or requestIdleCallback), or move CPU-bound work to a Web Worker, so input can be handled between chunks." },
      { type: "tradeoff", front: "First step when an interaction feels laggy?", back: "Profile in the DevTools Performance panel to find the long task / hot function on the main thread, rather than guessing. Then chunk, offload, or eliminate that work." },
    ],
    exercises: explain("explain-profiling", "Explain runtime profiling and long tasks", "Explain what a long task is, how it harms INP, how you'd profile main-thread work in DevTools, and the techniques to break up or offload that work."),
  },
  {
    slug: "perf-spa-memory-leaks",
    name: "Memory Leaks in SPAs",
    moduleSlug: "perf-runtime",
    description: "Why long-lived SPAs leak and how to find and fix retained memory.",
    lesson: {
      bodyMarkdown:
        "Unlike a page reload, an SPA keeps the same JS heap alive across many route changes, so small leaks accumulate into slowdowns and crashes. The usual suspects: **listeners/subscriptions/timers not torn down** on unmount (keeping their closures — and everything captured — alive), **detached DOM** nodes still referenced from JS (arrays, caches, closures), **unbounded caches/Maps** keyed by long-lived objects, and in React, **stale closures or refs** holding old data, or `setState` after unmount from an un-cancelled async call. Diagnose with Chrome DevTools **Memory** panel: take **heap snapshots** before/after repeating an action and compare retained size, or record an **allocation timeline** to see what's never freed; the **Detached** filter surfaces orphaned DOM. Fixes: always clean up in `useEffect`/lifecycle teardown (remove listeners, clear timers, unsubscribe, abort fetches), bound caches (LRU), and use `WeakMap`/`WeakRef` for object-keyed metadata.",
      pitfallsMarkdown:
        "- `addEventListener`/`setInterval`/store subscriptions without matching cleanup on unmount.\n- Caching DOM nodes or component instances that get removed → detached DOM retained.\n- Module-level singletons/caches that only grow.\n- Calling setState after unmount (uncancelled fetch/timer) — leak + warning.",
    },
    units: [
      { type: "concept", front: "Why do SPAs leak when multi-page apps rarely seem to?", back: "An SPA reuses one long-lived JS heap across route changes; a full page navigation discards the heap. So uncleaned listeners/timers/caches accumulate instead of being reset by reload." },
      { type: "fact", front: "Top SPA leak sources?", back: "Un-removed event listeners/timers/subscriptions, detached DOM still referenced in JS, unbounded caches keyed by objects, and uncancelled async (setState after unmount)." },
      { type: "tradeoff", front: "How do you find a leak in DevTools?", back: "Take heap snapshots before/after repeating an action and diff retained size; use the allocation timeline and the Detached DOM filter to spot what's never collected." },
    ],
    exercises: explain("explain-spa-leaks", "Explain SPA memory leaks", "Explain why SPAs accumulate leaks, the most common sources, how you'd find a leak with heap snapshots/allocation profiling, and the cleanup patterns that prevent them."),
  },
  {
    slug: "perf-rendering-strategies",
    name: "Rendering Strategies & Their Perf Impact",
    moduleSlug: "perf-delivery",
    description: "CSR, SSR, SSG, ISR, and streaming — the TTFB/LCP/INP tradeoffs.",
    lesson: {
      bodyMarkdown:
        "Where and when you render shifts the performance tradeoffs. **CSR** (ship JS, render in the browser): fast TTFB but blank until JS loads/executes → weak LCP and poor SEO; INP depends on bundle size. **SSR**: HTML rendered per request → meaningful content sooner and good SEO, but higher TTFB (server work) and a **hydration** cost (the JS must re-attach, which can delay INP). **SSG**: HTML built at deploy time → best TTFB/LCP and CDN-cacheable, but content is only as fresh as the last build. **ISR** regenerates static pages on a schedule/on-demand, blending SSG speed with freshness. **Streaming SSR** + Suspense flushes HTML in chunks so the shell paints immediately while slow data streams in (improving perceived load), and **React Server Components** cut shipped JS by rendering non-interactive parts on the server (smaller hydration → better INP). Pick by need: marketing/content → SSG/ISR; dynamic personalized → SSR/streaming; highly interactive app shell → CSR or RSC + selective hydration.",
      pitfallsMarkdown:
        "- Choosing CSR for content/SEO-critical pages (blank LCP, poor crawlability).\n- Ignoring hydration cost — large SSR pages can render fast but feel unresponsive (bad INP) until hydrated.\n- SSG for data that must be fresh per request (stale content) — use SSR/ISR.\n- Treating SSR as automatically faster; it improves first paint/SEO but raises TTFB and server cost.",
    },
    units: [
      { type: "tradeoff", front: "CSR vs SSR vs SSG on LCP, TTFB, SEO?", back: "CSR: low TTFB but blank until JS runs (weak LCP/SEO). SSR: content + SEO sooner, higher TTFB + hydration cost. SSG: best TTFB/LCP, CDN-cacheable, but content only as fresh as the last build." },
      { type: "concept", front: "What is hydration and why is it a perf concern?", back: "Hydration attaches React's event handlers/state to server-rendered HTML. It re-runs component logic on the client; large trees delay interactivity (INP) even though pixels appeared early." },
      { type: "fact", front: "How do streaming SSR and Server Components help?", back: "Streaming flushes HTML in chunks (shell paints early while slow data streams in). Server Components render non-interactive UI on the server, shipping less JS → smaller hydration → better INP." },
      { type: "tradeoff", front: "What does ISR buy you over plain SSG?", back: "Freshness without per-request rendering: pages are statically served but regenerated on a schedule or on-demand, blending SSG speed with up-to-date content." },
    ],
    exercises: explain("explain-rendering-strategies", "Explain rendering strategies and their perf impact", "Compare CSR, SSR, SSG, ISR, streaming SSR, and Server Components on TTFB, LCP, INP/hydration, freshness, and SEO, and explain how you'd pick one for a given page."),
  },
  {
    slug: "perf-caching-layers",
    name: "Caching Layers",
    moduleSlug: "perf-delivery",
    description: "Browser, CDN, service worker, and data caches — and invalidation.",
    lesson: {
      bodyMarkdown:
        "Frontend caching is a stack, each layer trading freshness for speed. **Browser HTTP cache**: `Cache-Control` freshness (`max-age`, `immutable`) + validators (`ETag`/`Last-Modified` → 304); the standard pattern is **content-hashed asset filenames with long `max-age` immutable**, and short/`no-cache` on HTML so new deploys are picked up. **CDN/edge cache**: shared cache near users, controlled by the same headers plus `s-maxage` and `stale-while-revalidate` (serve stale instantly while refetching in the background). **Service Worker / Cache API**: programmable cache for offline/PWA with explicit strategies (cache-first, network-first, stale-while-revalidate). **Application data cache**: in-memory client stores like React Query/SWR/Apollo with TTL, background refetch, and request dedup. The hard part is always **invalidation**: hash filenames so URLs change on deploy, version cache keys, and prefer revalidation over guessing TTLs for dynamic data.",
      pitfallsMarkdown:
        "- Long `max-age` on HTML or unhashed assets → users stuck on stale code after a deploy.\n- A service worker caching the wrong things / no update strategy → users trapped on an old app version.\n- No `stale-while-revalidate`, so every expiry causes a blocking refetch.\n- Cache key not including relevant params (user, locale) → serving the wrong cached response.",
    },
    units: [
      { type: "concept", front: "The standard browser caching pattern for assets vs HTML?", back: "Content-hashed asset filenames with Cache-Control: max-age=1yr, immutable (URL changes on deploy = safe). HTML served no-cache/short so new builds (and new asset URLs) are fetched." },
      { type: "fact", front: "What does stale-while-revalidate do?", back: "Serves the cached (possibly stale) response immediately while refetching a fresh copy in the background for next time — fast response without a blocking revalidation." },
      { type: "tradeoff", front: "Name the frontend caching layers from edge to app.", back: "Browser HTTP cache → CDN/edge cache (s-maxage, SWR) → Service Worker/Cache API (offline strategies) → application data cache (React Query/SWR/Apollo with TTL + dedup)." },
    ],
    exercises: explain("explain-caching-layers", "Explain frontend caching layers", "Explain the browser HTTP cache, CDN/edge cache, service worker cache, and app data cache, the headers/strategies each uses, and how you'd handle invalidation across them."),
  },
]

export const perfTrack: SeedTrack = {
  slug: "frontend-performance",
  name: "Frontend Performance Engineering",
  kind: "mastery",
  blurb: "Core Web Vitals, profiling, bundle/runtime/network/image/caching optimisation.",
  modules: [
    { slug: "perf-metrics", name: "Metrics", phase: "foundations" },
    { slug: "perf-delivery", name: "Delivery, Network & Caching", phase: "intermediate" },
    { slug: "perf-runtime", name: "Runtime & Memory", phase: "advanced" },
  ],
  competencies: attachResources(perfCompetencies, frontendResources),
}
