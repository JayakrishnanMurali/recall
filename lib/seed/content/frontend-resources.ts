import type { SeedResource } from "../shape"

/**
 * Curated "Go deeper" resources for the frontend-depth tracks (JS internals,
 * React internals, Browser internals, Frontend performance), keyed by competency
 * slug. Every URL is hand-verified to resolve (WebFetch-confirmed) — a broken
 * link erodes trust in the one place you turn when stuck, so a missing resource
 * beats a wrong one.
 */
export const frontendResources: Record<string, SeedResource[]> = {
  // ── JavaScript internals ──────────────────────────────────────────────────
  "js-event-loop": [
    { kind: "docs", label: "MDN — The event loop (execution model)", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Event_loop" },
    { kind: "article", label: "Jake Archibald — Tasks, microtasks, queues and schedules", url: "https://www.jakearchibald.com/2015/tasks-microtasks-queues-and-schedules/" },
  ],
  "js-closures-scope": [
    { kind: "docs", label: "MDN — Closures", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Closures" },
    { kind: "docs", label: "MDN — Functions: scope, nesting & closures", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Functions" },
  ],
  "js-this-binding": [
    { kind: "docs", label: "MDN — this", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/this" },
    { kind: "docs", label: "MDN — Function.prototype.bind()", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Function/bind" },
  ],
  "js-prototype-chain": [
    { kind: "docs", label: "MDN — Inheritance and the prototype chain", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Inheritance_and_the_prototype_chain" },
    { kind: "docs", label: "MDN — Object.create()", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/create" },
  ],
  "js-promises-async": [
    { kind: "docs", label: "MDN — Using promises (chaining, combinators, timing)", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Using_promises" },
    { kind: "docs", label: "MDN — async function", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/async_function" },
  ],
  "js-generators-iterators": [
    { kind: "docs", label: "MDN — Iterators and generators", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Iterators_and_generators" },
    { kind: "docs", label: "MDN — Iteration protocols", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Iteration_protocols" },
  ],
  "js-modules": [
    { kind: "docs", label: "MDN — JavaScript modules", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Modules" },
    { kind: "article", label: "web.dev — How CommonJS makes your bundles larger (tree-shaking)", url: "https://web.dev/articles/commonjs-larger-bundles" },
  ],
  "js-memory-gc": [
    { kind: "docs", label: "MDN — Memory management & garbage collection", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Memory_management" },
    { kind: "article", label: "v8.dev — Trash talk: the Orinoco garbage collector", url: "https://v8.dev/blog/trash-talk" },
  ],
  "js-coercion-equality": [
    { kind: "docs", label: "MDN — Equality comparisons and sameness (== vs === vs Object.is)", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Equality_comparisons_and_sameness" },
    { kind: "docs", label: "MDN — Equality (==) operator: abstract equality & coercion", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Equality" },
  ],
  "js-debounce-throttle": [
    { kind: "article", label: "CSS-Tricks — Debouncing and Throttling Explained Through Examples", url: "https://css-tricks.com/debouncing-throttling-explained-examples/" },
  ],
  "js-event-delegation": [
    { kind: "docs", label: "MDN — Event bubbling and delegation", url: "https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Scripting/Event_bubbling" },
    { kind: "docs", label: "MDN — Introduction to events", url: "https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Scripting/Events" },
  ],

  // ── React internals ───────────────────────────────────────────────────────
  "react-render-commit": [
    { kind: "docs", label: "react.dev — Render and Commit", url: "https://react.dev/learn/render-and-commit" },
  ],
  "react-reconciliation": [
    { kind: "docs", label: "react.dev — Preserving and Resetting State (reconciliation by position)", url: "https://react.dev/learn/preserving-and-resetting-state" },
    { kind: "docs", label: "react.dev — Rendering Lists (keys)", url: "https://react.dev/learn/rendering-lists" },
  ],
  "react-hooks-rules": [
    { kind: "docs", label: "react.dev — Rules of Hooks", url: "https://react.dev/reference/rules/rules-of-hooks" },
    { kind: "article", label: "Dan Abramov — Why Do Hooks Rely on Call Order?", url: "https://overreacted.io/why-do-hooks-rely-on-call-order/" },
  ],
  "react-context-rerenders": [
    { kind: "docs", label: "react.dev — useContext (re-render behavior)", url: "https://react.dev/reference/react/useContext" },
    { kind: "docs", label: "react.dev — Passing Data Deeply with Context", url: "https://react.dev/learn/passing-data-deeply-with-context" },
  ],
  "react-effects-lifecycle": [
    { kind: "docs", label: "react.dev — Synchronizing with Effects (cleanup, deps)", url: "https://react.dev/learn/synchronizing-with-effects" },
    { kind: "docs", label: "react.dev — useEffect reference", url: "https://react.dev/reference/react/useEffect" },
    { kind: "article", label: "Dan Abramov — A Complete Guide to useEffect", url: "https://overreacted.io/a-complete-guide-to-useeffect/" },
  ],
  "react-memoization": [
    { kind: "docs", label: "react.dev — useMemo", url: "https://react.dev/reference/react/useMemo" },
    { kind: "docs", label: "react.dev — useCallback", url: "https://react.dev/reference/react/useCallback" },
    { kind: "docs", label: "react.dev — memo (React.memo)", url: "https://react.dev/reference/react/memo" },
  ],
  "react-refs-portals": [
    { kind: "docs", label: "react.dev — Manipulating the DOM with Refs", url: "https://react.dev/learn/manipulating-the-dom-with-refs" },
    { kind: "docs", label: "react.dev — createPortal", url: "https://react.dev/reference/react-dom/createPortal" },
  ],
  "react-suspense-transitions": [
    { kind: "docs", label: "react.dev — <Suspense>", url: "https://react.dev/reference/react/Suspense" },
    { kind: "docs", label: "react.dev — useTransition", url: "https://react.dev/reference/react/useTransition" },
  ],
  "react-error-boundaries": [
    { kind: "docs", label: "react.dev — Component: Error Boundaries", url: "https://react.dev/reference/react/Component" },
  ],
  "react-controlled-uncontrolled": [
    { kind: "docs", label: "react.dev — <input>: controlled vs uncontrolled", url: "https://react.dev/reference/react-dom/components/input" },
    { kind: "docs", label: "react.dev — Preserving and Resetting State (key remounting)", url: "https://react.dev/learn/preserving-and-resetting-state" },
  ],

  // ── Browser internals ─────────────────────────────────────────────────────
  "browser-rendering-pipeline": [
    { kind: "docs", label: "MDN — Critical rendering path", url: "https://developer.mozilla.org/en-US/docs/Web/Performance/Critical_rendering_path" },
    { kind: "article", label: "web.dev — Critical Rendering Path", url: "https://web.dev/articles/critical-rendering-path" },
    { kind: "docs", label: "MDN — How browsers work (populating the page)", url: "https://developer.mozilla.org/en-US/docs/Web/Performance/Guides/How_browsers_work" },
  ],
  "browser-network-cache": [
    { kind: "docs", label: "MDN — HTTP caching", url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Caching" },
    { kind: "article", label: "web.dev — Content delivery networks (CDNs)", url: "https://web.dev/articles/content-delivery-networks" },
  ],
  "browser-event-loop": [
    { kind: "docs", label: "MDN — The event loop", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Event_loop" },
    { kind: "docs", label: "MDN — Using microtasks with queueMicrotask()", url: "https://developer.mozilla.org/en-US/docs/Web/API/HTML_DOM_API/Microtask_guide" },
    { kind: "docs", label: "MDN — Window.requestAnimationFrame()", url: "https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame" },
  ],
  "browser-storage": [
    { kind: "docs", label: "MDN — Web Storage API (local/session)", url: "https://developer.mozilla.org/en-US/docs/Web/API/Web_Storage_API" },
    { kind: "docs", label: "MDN — IndexedDB API", url: "https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API" },
    { kind: "docs", label: "MDN — Using HTTP cookies", url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Cookies" },
  ],
  "browser-web-security": [
    { kind: "docs", label: "MDN — Security on the web", url: "https://developer.mozilla.org/en-US/docs/Web/Security" },
    { kind: "docs", label: "MDN — Cross-Origin Resource Sharing (CORS)", url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS" },
    { kind: "docs", label: "MDN — Content Security Policy (CSP)", url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/CSP" },
  ],
  "browser-web-workers": [
    { kind: "docs", label: "MDN — Using Web Workers", url: "https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Using_web_workers" },
    { kind: "article", label: "web.dev — Run JavaScript off the main thread", url: "https://web.dev/articles/off-main-thread" },
  ],
  "browser-dom-events": [
    { kind: "docs", label: "MDN — Introduction to events", url: "https://developer.mozilla.org/en-US/docs/Learn/JavaScript/Building_blocks/Events" },
    { kind: "docs", label: "MDN — Event bubbling, capture & propagation", url: "https://developer.mozilla.org/en-US/docs/Learn/JavaScript/Building_blocks/Event_bubbling" },
  ],
  "browser-accessibility": [
    { kind: "docs", label: "MDN — ARIA", url: "https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA" },
    { kind: "docs", label: "MDN — WAI-ARIA basics", url: "https://developer.mozilla.org/en-US/docs/Learn/Accessibility/WAI-ARIA_basics" },
    { kind: "article", label: "web.dev — Learn Accessibility (course)", url: "https://web.dev/learn/accessibility" },
  ],

  // ── Frontend performance ──────────────────────────────────────────────────
  "perf-core-web-vitals": [
    { kind: "docs", label: "web.dev — Web Vitals", url: "https://web.dev/articles/vitals" },
    { kind: "article", label: "web.dev — Largest Contentful Paint (LCP)", url: "https://web.dev/articles/lcp" },
    { kind: "article", label: "web.dev — Interaction to Next Paint (INP)", url: "https://web.dev/articles/inp" },
  ],
  "perf-bundle-optimization": [
    { kind: "article", label: "web.dev — Reduce JS payloads with code splitting", url: "https://web.dev/articles/reduce-javascript-payloads-with-code-splitting" },
    { kind: "docs", label: "MDN — Tree shaking (glossary)", url: "https://developer.mozilla.org/en-US/docs/Glossary/Tree_shaking" },
  ],
  "perf-reflow-repaint": [
    { kind: "article", label: "web.dev — Rendering performance (the pixel pipeline)", url: "https://web.dev/articles/rendering-performance" },
    { kind: "article", label: "web.dev — Avoid large layouts & layout thrashing", url: "https://web.dev/articles/avoid-large-complex-layouts-and-layout-thrashing" },
  ],
  "perf-network-optimization": [
    { kind: "article", label: "web.dev — Preload critical assets", url: "https://web.dev/articles/preload-critical-assets" },
    { kind: "article", label: "web.dev — Reduce payloads with text compression", url: "https://web.dev/articles/reduce-network-payloads-using-text-compression" },
    { kind: "docs", label: "MDN — HTTP connection management", url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Connection_management_in_HTTP_1.x" },
  ],
  "perf-image-optimization": [
    { kind: "docs", label: "MDN — Image file type and format guide (AVIF/WebP)", url: "https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Formats/Image_types" },
    { kind: "article", label: "web.dev — Learn Images (course)", url: "https://web.dev/learn/images" },
    { kind: "docs", label: "MDN — Lazy loading", url: "https://developer.mozilla.org/en-US/docs/Web/Performance/Guides/Lazy_loading" },
  ],
  "perf-profiling-long-tasks": [
    { kind: "article", label: "web.dev — Optimize long tasks", url: "https://web.dev/articles/optimize-long-tasks" },
    { kind: "docs", label: "Chrome DevTools — Analyze runtime performance", url: "https://developer.chrome.com/docs/devtools/performance" },
  ],
  "perf-spa-memory-leaks": [
    { kind: "docs", label: "MDN — Memory management & garbage collection", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Memory_management" },
    { kind: "docs", label: "Chrome DevTools — Fix memory problems (detached nodes)", url: "https://developer.chrome.com/docs/devtools/memory-problems" },
  ],
  "perf-rendering-strategies": [
    { kind: "article", label: "web.dev — Rendering on the Web (CSR/SSR/SSG tradeoffs)", url: "https://web.dev/articles/rendering-on-the-web" },
  ],
  "perf-caching-layers": [
    { kind: "article", label: "web.dev — Service workers & the Cache Storage API", url: "https://web.dev/articles/service-workers-cache-storage" },
    { kind: "docs", label: "MDN — HTTP caching", url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Caching" },
    { kind: "article", label: "web.dev — Content delivery networks (CDNs)", url: "https://web.dev/articles/content-delivery-networks" },
  ],
}
