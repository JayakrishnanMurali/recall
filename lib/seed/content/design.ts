/**
 * Design tracks (PRD v3 §05 tracks 5–6). Lessons build the schema; `design-prompt`
 * exercises are proven via the clipboard design grader (PRD §04). Depth grows the
 * tracks to a senior interview bar — each competency carries a lesson, knowledge
 * cards, and a realistic design prompt with constraints. Authored, no AI fill.
 */
import type { SeedCompetency, SeedTrack } from "../shape"
import { attachResources } from "./attach-resources"
import { designResources } from "./design-resources"

function designPrompt(
  slug: string,
  title: string,
  prompt: string,
  constraints: string,
): SeedCompetency["exercises"] {
  return [
    {
      kind: "design-prompt",
      slug,
      title,
      promptMarkdown: prompt,
      constraintsMarkdown: constraints,
      estimateMinutes: 45,
    },
  ]
}

const feDesignCompetencies: SeedCompetency[] = [
  {
    slug: "fe-component-architecture",
    name: "Component Architecture & Data Flow",
    moduleSlug: "fe-design-foundations",
    description: "Decompose a complex UI; state ownership, data flow, boundaries.",
    lesson: {
      bodyMarkdown:
        "Frontend system design is scored on: clarifying requirements, a sensible **component model**, **data flow** (where state lives, server vs client, caching), **tradeoffs** (rendering strategy, optimistic updates), **performance** (virtualisation, pagination), and **scale/edge cases** (offline, errors, a11y). Drive ownership of state down to the lowest common ancestor; lift only what's shared. Separate **container** (data-fetching, orchestration) from **presentational** (props-in, render-out) so the latter stay testable and reusable. Define **component boundaries** along the seams that change independently and re-render independently — a boundary that re-renders on every keystroke shouldn't wrap a heavy list.",
      pitfallsMarkdown: "- Jumping to components before pinning requirements.\n- Ignoring loading/error/empty states and a11y.\n- One god-component that owns all state and re-renders the whole tree.\n- Prop-drilling shared state ten levels instead of a context/store boundary.",
    },
    units: [
      { type: "tradeoff", front: "Where should a piece of state live?", back: "At the lowest common ancestor of everything that reads it; co-locate, lift only what's shared, keep server state in a cache layer." },
      { type: "concept", front: "The dimensions a FE design answer is scored on", back: "Requirements, component model, data flow, tradeoffs, performance, scale/edge cases." },
      { type: "concept", front: "Container vs presentational components", back: "Container: fetches data, holds state, orchestrates. Presentational: pure props-in/render-out — reusable and trivially testable." },
      { type: "trigger", front: "Signal: 'this list re-renders on every keystroke'", back: "Your component boundary is wrong — the input's state is lifted above the expensive subtree. Co-locate input state or memoise the boundary." },
    ],
    exercises: designPrompt(
      "design-news-feed",
      "Design a news feed UI",
      "Design the frontend for an infinite news feed (e.g. Facebook/Twitter). Cover component breakdown, data fetching & caching, pagination/virtualisation, optimistic interactions, and edge/error states.",
      "Mobile + web. Millions of users. Posts contain text, images, video. Must feel instant.",
    ),
  },
  {
    slug: "fe-rendering-strategy",
    name: "Rendering Strategy (CSR/SSR/Streaming)",
    moduleSlug: "fe-design-foundations",
    description: "Choose CSR vs SSR vs SSG vs streaming under constraints.",
    lesson: {
      bodyMarkdown:
        "Pick rendering by the content's needs: **SSG** for static/marketing, **SSR** for dynamic+SEO+fast first paint, **CSR** for app-shell dashboards behind auth, **streaming SSR** to send shell early and hydrate progressively. The axes are TTFB, SEO, interactivity latency, and server cost. Modern frameworks split further: **ISR/on-demand revalidation** for mostly-static-but-occasionally-changing pages, **RSC (server components)** to keep data-fetching and heavy deps off the client bundle, and **islands/partial hydration** to ship interactivity only where it's needed. Watch **hydration cost** — fully hydrating a large SSR page can make it *feel* slower than CSR despite a fast first paint.",
      pitfallsMarkdown: "- CSR for SEO-critical content.\n- SSR everything and pay server cost where SSG would do.\n- Forgetting hydration is a second pass that blocks interactivity (TTI ≠ FCP).\n- A 'flash of skeleton' because you stream without prioritising above-the-fold data.",
    },
    units: [
      { type: "tradeoff", front: "CSR vs SSR vs streaming — when each?", back: "CSR: auth'd app shells, no SEO. SSR: dynamic + SEO + fast first paint. Streaming: send shell early, hydrate progressively. SSG: static content." },
      { type: "concept", front: "Why can SSR feel slower than CSR despite fast FCP?", back: "Hydration: the client re-runs JS to attach handlers. Until TTI the page looks ready but isn't interactive. Large bundles widen this gap." },
      { type: "concept", front: "ISR / on-demand revalidation — when?", back: "Mostly-static content that changes occasionally (product pages, blog). Serve cached HTML, regenerate in background or on a revalidation trigger." },
    ],
    exercises: designPrompt(
      "design-rendering-ecommerce",
      "Choose a rendering strategy for an e-commerce site",
      "Recommend a rendering strategy for an e-commerce site (home, category, product, cart, checkout). Justify per route against SEO, TTFB, interactivity, and server cost.",
      "SEO matters for product/category pages. Checkout is auth'd and dynamic.",
    ),
  },
  {
    slug: "fe-state-management",
    name: "State Management at Scale",
    moduleSlug: "fe-design-architecture",
    description: "Client vs server state, normalization, caching, store choice.",
    lesson: {
      bodyMarkdown:
        "The first move is to **split state by kind**, not by feature: **server state** (data owned by the backend — fetched, cached, can go stale) is fundamentally different from **client state** (UI state the frontend owns — modals, form drafts, toggles). Conflating them is the classic mistake: people put fetched data in Redux and then hand-write loading/error/refetch/invalidation that a server-cache library (React Query, SWR, RTK Query, Apollo) gives for free. For server state you reason about **caching** (stale-while-revalidate, cache keys, TTL), **invalidation** (after a mutation, which keys to refetch), and **normalization** (store entities by id in a flat map so one update fans out to every view, avoiding duplicate/stale copies). For client state, pick the lightest tool that fits: local `useState` → lifted state → context for low-frequency globals (theme, auth) → an external store (Zustand/Jotai/Redux) when you need cross-tree updates, selectors, or middleware. Prefer **selectors + memoisation** to stop a single store update re-rendering the world.",
      pitfallsMarkdown: "- Putting server data in a global client store and reinventing cache/invalidation.\n- Denormalised duplicate copies of the same entity going stale independently.\n- One big context so every consumer re-renders on any change.\n- Reaching for Redux when `useState`/context would do.",
    },
    units: [
      { type: "tradeoff", front: "Server state vs client state — why split them?", back: "Server state is remote, cacheable, can go stale → use a query cache (React Query/SWR) for fetch/cache/invalidate/refetch. Client state is UI-owned → useState/context/store. Don't manage server data by hand in a client store." },
      { type: "concept", front: "Why normalize cached entities?", back: "Store entities by id in a flat map. One update mutates one record and every view reading that id updates — no duplicate copies drifting out of sync." },
      { type: "concept", front: "Stale-while-revalidate", back: "Serve cached (possibly stale) data instantly for a snappy UI, refetch in the background, swap in fresh data when it lands." },
      { type: "tradeoff", front: "Context vs external store", back: "Context: low-frequency globals (theme, auth, locale) — every consumer re-renders on change. External store + selectors: high-frequency or cross-tree state where you want fine-grained, memoised updates." },
      { type: "trigger", front: "Signal: 'after I save, the list shows stale data'", back: "Missing cache invalidation. After the mutation, invalidate/refetch the affected query keys (or optimistically patch the cache)." },
    ],
    exercises: designPrompt(
      "design-state-kanban",
      "Design state management for a Kanban board",
      "Design the state layer for a Trello-style board with cards, lists, labels, assignees, and drag-and-drop reordering shared across collaborators. Specify what is server vs client state, your cache/normalization scheme, and how a card move propagates to other views and other users.",
      "Boards with 1000s of cards. Drag must feel instant (optimistic). Multiple users edit the same board. Mutations must invalidate or patch the cache correctly.",
    ),
  },
  {
    slug: "fe-realtime-updates",
    name: "Real-Time Updates",
    moduleSlug: "fe-design-architecture",
    description: "WebSockets vs SSE vs polling; reconnection, ordering, presence.",
    lesson: {
      bodyMarkdown:
        "Choose the transport by directionality and frequency. **Polling** (interval `GET`s) is simplest and firewall-friendly but trades latency for request overhead; **long-polling** holds the request open until data arrives. **SSE** (Server-Sent Events) is a one-way server→client stream over plain HTTP with built-in auto-reconnect and event ids — great for feeds, notifications, dashboards. **WebSockets** are full-duplex and low-latency — the right call for chat, collaborative editing, multiplayer, and presence, at the cost of a stateful connection and your own reconnection/auth handling. Regardless of transport, design for the hard parts: **reconnection with backoff**, **catch-up after a gap** (resume from a last-seen cursor/sequence id so you don't lose or dup messages), **message ordering & dedup**, and **backpressure** (drop/coalesce when the client can't keep up). For collaborative editing you'll layer **CRDTs or OT** on top to merge concurrent edits, and **presence** (who's online, cursors) is usually a separate, lossy, high-frequency channel.",
      pitfallsMarkdown: "- WebSockets for a one-way notification feed where SSE (auto-reconnect, simpler) fits.\n- No reconnect/backoff — a blip kills realtime until refresh.\n- No catch-up cursor — messages lost or duplicated across a reconnect.\n- Rendering every high-frequency presence event instead of coalescing/throttling.",
    },
    units: [
      { type: "tradeoff", front: "WebSocket vs SSE vs polling", back: "Polling: simple, latency-for-overhead. SSE: one-way server→client over HTTP, auto-reconnect — feeds/notifications. WebSocket: full-duplex, low-latency — chat/collab/presence, but stateful & you own reconnect." },
      { type: "concept", front: "How do you avoid losing messages across a reconnect?", back: "Track a last-seen sequence id/cursor; on reconnect send it and the server replays everything after it. Dedup by id on the client." },
      { type: "concept", front: "Presence channel design", back: "Separate high-frequency, lossy channel (heartbeats/cursors). Coalesce/throttle on render; presence can be eventually consistent — exact ordering doesn't matter." },
      { type: "tradeoff", front: "CRDT vs OT for collaborative editing", back: "Both merge concurrent edits. OT: central server transforms ops (Google Docs lineage). CRDT: conflict-free data types merge peer-to-peer without a central transformer — simpler offline, larger metadata." },
    ],
    exercises: designPrompt(
      "design-docs-presence",
      "Design Google Docs presence & live cursors",
      "Design the frontend for live presence in a collaborative document: who is viewing, live cursor positions, and selection highlights, alongside the collaborative text edits. Specify transport, the presence vs edit channels, reconnection/catch-up, and how you keep the UI smooth under many simultaneous editors.",
      "Up to ~50 concurrent editors per doc. Cursor updates are high-frequency. Edits must not be lost or reordered. Network blips and tab-backgrounding are common.",
    ),
  },
  {
    slug: "fe-pagination-virtualization",
    name: "Pagination, Infinite Scroll & Virtualization",
    moduleSlug: "fe-design-performance",
    description: "Offset vs cursor pagination, windowing, scroll restoration.",
    lesson: {
      bodyMarkdown:
        "Two independent problems often conflated: **how you fetch** (pagination) and **how you render** (virtualization). For fetching, prefer **cursor (keyset) pagination** over **offset/limit** for feeds: offset gets slow on deep pages and *skips or duplicates* items when the list mutates between requests; a cursor (`?after=<opaque>`) is stable and O(1) to resume. **Infinite scroll** layers a sentinel + `IntersectionObserver` to fetch the next page near the bottom — pair it with a 'load more' fallback for accessibility and with **scroll restoration** so back-navigation returns to position. For rendering huge lists, **windowing/virtualization** mounts only the visible rows (plus a small overscan), keeping the DOM tiny — essential past a few thousand rows; variable-height rows need a measurement cache. Decide deliberately between infinite scroll (engagement feeds) and classic pagination (search results, tables where users want to jump to a page or deep-link).",
      pitfallsMarkdown: "- Offset pagination on a live feed → items skipped/duplicated as the list shifts.\n- Infinite scroll with no 'load more' fallback or scroll restoration (a11y + lost-position bugs).\n- Rendering 10k DOM nodes instead of virtualizing.\n- Virtualizing variable-height rows without a measurement cache → jumpy scroll.",
    },
    units: [
      { type: "tradeoff", front: "Offset vs cursor pagination", back: "Offset/limit: simple, lets you jump to page N, but slow on deep pages and skips/dups items when the list mutates. Cursor/keyset: stable across inserts, O(1) resume, but no random page jump — ideal for feeds." },
      { type: "concept", front: "What does list virtualization do?", back: "Renders only the rows in the viewport (+ small overscan), recycling DOM nodes as you scroll. Keeps the DOM tiny and scroll smooth for huge lists." },
      { type: "tradeoff", front: "Infinite scroll vs classic pagination", back: "Infinite scroll: engagement/discovery feeds. Pagination: search/tables where users jump to a page, deep-link, or need a sense of total — also more accessible by default." },
      { type: "trigger", front: "Signal: variable-height rows + janky virtualized scroll", back: "You need a measurement cache: measure rows as they render, store heights, and reconcile estimated vs actual offsets to stop the scrollbar jumping." },
    ],
    exercises: designPrompt(
      "design-infinite-feed",
      "Design an infinite, virtualized feed",
      "Design the frontend for an infinite feed of mixed-height cards (text/image/video). Specify the pagination scheme, the fetch trigger, virtualization with variable heights, scroll restoration on back-nav, and how new items prepended at the top behave.",
      "Lists can reach 50k+ items. Mobile + desktop. Items insert/delete live. Back-navigation must restore scroll position. Must stay accessible.",
    ),
  },
  {
    slug: "fe-offline-pwa",
    name: "Offline, PWA & Optimistic UI",
    moduleSlug: "fe-design-performance",
    description: "Service workers, caching, optimistic updates, sync & conflicts.",
    lesson: {
      bodyMarkdown:
        "Resilience to a flaky network is a senior signal. A **service worker** sits between the app and network as a programmable proxy: cache the **app shell** (cache-first) for instant loads, use **stale-while-revalidate** for data, and **network-first with cache fallback** for freshness-sensitive content. For writes, an **offline queue** (persisted in IndexedDB) records mutations and replays them on reconnect via the **Background Sync** API. **Optimistic UI** applies the expected result immediately (snappy), tracks the in-flight mutation, and **rolls back** if the server rejects — so you must keep a pre-mutation snapshot and surface a clear error/retry on failure. Offline writes raise **conflict resolution**: last-write-wins is simple but loses data; better is versioning/CRDTs or surfacing a merge UI. A real PWA also needs a manifest, install prompt handling, and an **update flow** (a new service worker waits until tabs close — prompt the user to refresh).",
      pitfallsMarkdown: "- Optimistic update with no rollback path → UI lies when the server rejects.\n- Caching everything cache-first → users stuck on stale data with no way to refresh.\n- Ignoring service-worker update/skipWaiting → users pinned to an old build.\n- Replaying queued writes with no conflict strategy → silent data loss.",
    },
    units: [
      { type: "concept", front: "Service worker caching strategies", back: "Cache-first (app shell, static assets), network-first w/ cache fallback (fresh-sensitive), stale-while-revalidate (serve cache, refresh in bg). Pick per resource type." },
      { type: "concept", front: "Optimistic UI — the three pieces", back: "1) Apply expected result immediately. 2) Keep a pre-mutation snapshot + track the in-flight request. 3) On failure, roll back to the snapshot and surface retry." },
      { type: "concept", front: "How do offline writes survive a reload?", back: "Persist a mutation queue in IndexedDB and replay on reconnect (Background Sync). In-memory queues die with the tab." },
      { type: "tradeoff", front: "Conflict resolution for offline edits", back: "Last-write-wins: simple, can lose data. Versioning/optimistic-concurrency: reject stale writes. CRDTs/merge UI: preserve concurrent intent at higher complexity." },
    ],
    exercises: designPrompt(
      "design-offline-notes",
      "Design an offline-first notes app",
      "Design the frontend for a notes app that works fully offline and syncs when back online. Cover the service-worker cache strategy, the offline write queue, optimistic create/edit/delete with rollback, conflict resolution when the same note was edited on two devices, and the PWA update flow.",
      "Must open and edit with zero network. Edits sync on reconnect. Same note may be edited on two devices offline. App updates must reach users without breaking in-flight edits.",
    ),
  },
  {
    slug: "fe-design-systems",
    name: "Design Systems & Component API Design",
    moduleSlug: "fe-design-system-craft",
    description: "Reusable component APIs, theming/tokens, composition, versioning.",
    lesson: {
      bodyMarkdown:
        "A design system is a product: its **component APIs** are the contract. Good APIs are **composable** (compound components / slots like `<Select><Select.Option/></Select>` beat a giant config-object prop), expose a **controlled + uncontrolled** mode (accept `value`+`onChange` *or* `defaultValue`), and keep props **orthogonal** (no boolean explosion — prefer a `variant`/`size` enum over `isPrimary`+`isLarge`+`isGhost`). Build on **design tokens** (semantic, themeable variables: `color.bg.surface`, `space.4`) rather than raw hex/px so theming and dark mode are a token swap, not a rewrite. Accessibility lives in the primitives (focus management, ARIA, keyboard) so app teams get it for free — often by wrapping a headless lib (Radix/Headless UI). Treat the system as **versioned and governed**: semver, a changelog, deprecation paths, visual regression tests, and docs (Storybook). The hardest tradeoff is **flexibility vs consistency** — escape hatches (`className`, `asChild`, style props) unlock teams but erode consistency, so gate them deliberately.",
      pitfallsMarkdown: "- Boolean-prop explosion instead of `variant`/`size` enums.\n- One mega config-object prop instead of composition/slots.\n- Hard-coded colors/spacing instead of semantic tokens → theming is a rewrite.\n- A11y bolted on per-app instead of baked into primitives.\n- No versioning/deprecation policy → every change is a breaking change.",
    },
    units: [
      { type: "tradeoff", front: "Compound components vs config-object props", back: "Compound/slots (`<Tabs><Tab/></Tabs>`): flexible composition, readable, extensible. Config-object: terse but rigid and grows unbounded. Prefer composition for anything with variable children." },
      { type: "concept", front: "Controlled vs uncontrolled component", back: "Controlled: parent owns state via `value`+`onChange`. Uncontrolled: component owns it via `defaultValue` + a ref. A good primitive supports both." },
      { type: "concept", front: "Why design tokens?", back: "Semantic, themeable variables (`color.bg.surface`, `space.4`) decouple intent from raw values. Dark mode/rebrand becomes a token swap, not a component rewrite." },
      { type: "tradeoff", front: "Flexibility vs consistency in a design system", back: "Escape hatches (`className`, `asChild`, style props) unblock product teams but let designs drift. Gate them deliberately; lean on tokens + variants to stay consistent." },
    ],
    exercises: designPrompt(
      "design-component-api-select",
      "Design the API for a reusable Select/Combobox",
      "Design the public component API for a production Select/Combobox in a design system. Specify the prop/composition shape, controlled vs uncontrolled support, async option loading, multi-select, theming via tokens, accessibility (keyboard + ARIA), and how you'd version it without breaking consumers.",
      "Used by many teams. Must support single + multi select, async search, custom option rendering, full keyboard a11y, and theming. Changes must not break existing call sites.",
    ),
  },
  {
    slug: "fe-accessibility-i18n",
    name: "Accessibility & i18n at Scale",
    moduleSlug: "fe-design-system-craft",
    description: "WCAG, keyboard/focus/ARIA, RTL, locale formatting, pluralization.",
    lesson: {
      bodyMarkdown:
        "At a senior bar, a11y and i18n are architecture decisions, not a final-pass cleanup. **Accessibility**: use **semantic HTML first** (a real `<button>`/`<nav>`/`<dialog>` beats ARIA on a `<div>`), make everything **keyboard operable** with a visible focus ring and a logical tab order, manage **focus** on route changes and in modals (trap focus, restore it on close), and reserve **ARIA** for gaps semantics can't cover (live regions for async updates, `aria-expanded`, roles). Target **WCAG AA** (contrast, labels, hit targets) and test with a screen reader, not just an axe scan. **Internationalization**: never concatenate translated strings — use **ICU message format** with named placeholders, **pluralization** rules (many languages have >2 plural categories), and locale-aware **`Intl`** for dates/numbers/currency/relative-time. Plan for **RTL** (logical CSS properties `margin-inline-start`, mirrored layouts), **text expansion** (German/Finnish run ~30% longer — don't fix widths), and a **lazy-loaded message catalog** per locale so you don't ship every language to every user.",
      pitfallsMarkdown: "- `<div onClick>` instead of `<button>` — no keyboard, no role.\n- Modal that doesn't trap/restore focus → keyboard users get lost.\n- String concatenation for translations → broken grammar/word order.\n- Fixed widths that overflow after text expansion or in RTL.\n- Assuming two plural forms; ignoring `Intl` for dates/currency.",
    },
    units: [
      { type: "concept", front: "Semantic HTML vs ARIA-on-a-div", back: "Prefer real elements (`<button>`, `<nav>`, `<dialog>`) — they bring role, keyboard, and focus for free. ARIA only patches what semantics can't express (live regions, expanded state)." },
      { type: "concept", front: "Focus management for a modal", back: "Move focus into the modal on open, trap it inside, return focus to the trigger on close, and close on Escape. Otherwise keyboard/SR users get stranded." },
      { type: "concept", front: "Why not concatenate translated strings?", back: "Word order and grammar differ by language. Use ICU messages with named placeholders + plural/select rules so translators control the full sentence." },
      { type: "tradeoff", front: "Shipping i18n message catalogs", back: "Lazy-load the active locale's catalog (and split by route) rather than bundling every language for every user. Trade a fetch on locale switch for a smaller initial bundle." },
      { type: "trigger", front: "Signal: layout breaks in German/Arabic", back: "Text expansion (~30% longer) or RTL. Stop using fixed widths and physical margins; use logical properties (`margin-inline-start`) and flexible layouts." },
    ],
    exercises: designPrompt(
      "design-i18n-a11y-dashboard",
      "Make a data dashboard accessible & localized",
      "Design the a11y + i18n architecture for a multi-tenant analytics dashboard (tables, charts, filters, modals). Cover keyboard/focus/SR support for the interactive widgets, ARIA live regions for async updates, the message-catalog + ICU strategy, locale-aware number/date/currency formatting, and RTL support.",
      "Ships in 12 locales including Arabic (RTL). Charts and tables update live. Must meet WCAG AA and be fully keyboard + screen-reader operable.",
    ),
  },
  {
    slug: "fe-resilient-states",
    name: "Error, Loading & Empty States & Resilience",
    moduleSlug: "fe-design-performance",
    description: "Skeletons, error boundaries, retries, graceful degradation.",
    lesson: {
      bodyMarkdown:
        "Every async surface has (at least) four states — **loading, empty, error, success** — and senior candidates design all of them, not just the happy path. For **loading**, prefer **skeletons** that match final layout (no content-shift, perceived speed) over spinners, and reserve space to keep **CLS** low; use **suspense boundaries** to stream sections independently so one slow query doesn't block the page. For **error**, scope **error boundaries** so a failed widget doesn't blank the whole app, distinguish **retryable** (network/5xx → exponential backoff + retry button) from **fatal** (404/permission → clear message + next action), and never strand the user. **Empty** states are a design opportunity (first-run guidance vs no-results vs cleared-filters). Build in **graceful degradation**: render partial data when one panel fails, fall back to cached/last-known values, and surface a non-blocking toast rather than a full-page crash. Always reserve image/media dimensions and use **optimistic + rollback** so failures are visible and recoverable.",
      pitfallsMarkdown: "- Only the happy path — no empty/error states designed.\n- One top-level error boundary so any failure blanks the whole app.\n- Spinners everywhere → layout shift + 'is it stuck?' anxiety.\n- Treating all errors the same (retry on a 403, no retry on a network blip).\n- Silent failures with no toast/retry — the user thinks it worked.",
    },
    units: [
      { type: "concept", front: "The states every async surface needs", back: "Loading, empty, error, success — design all four. Empty splits further into first-run, no-results, and cleared-filters." },
      { type: "tradeoff", front: "Skeleton vs spinner", back: "Skeleton: matches final layout, lower CLS, higher perceived speed, signals *what* is coming. Spinner: cheap but no layout, feels stuck on long waits. Prefer skeletons for content regions." },
      { type: "concept", front: "Scoping error boundaries", back: "Wrap independent regions (a widget, a panel) so a failure degrades just that region with a retry, instead of one root boundary blanking the app." },
      { type: "tradeoff", front: "Retryable vs fatal errors", back: "Retryable (network/5xx/timeout): exponential backoff + retry affordance. Fatal (404/403/validation): clear message + a next action — don't auto-retry." },
    ],
    exercises: designPrompt(
      "design-resilient-dashboard",
      "Design resilient states for a multi-widget dashboard",
      "Design the loading/empty/error/resilience strategy for a dashboard composed of independent widgets (each its own API call). Cover skeletons + suspense streaming, per-widget error boundaries with retry, retryable vs fatal handling, partial-data rendering, and offline/last-known fallback.",
      "12+ widgets, each a separate API. Some are slow, some occasionally fail. One failure must not blank the page. Must minimize layout shift and never strand the user.",
    ),
  },
  {
    slug: "fe-media-delivery",
    name: "Image & Media Delivery",
    moduleSlug: "fe-design-performance",
    description: "Responsive images, lazy-loading, formats, CDN, video streaming.",
    lesson: {
      bodyMarkdown:
        "Media is usually the heaviest payload, so its delivery is a performance lever. **Responsive images** ship the right pixels: `srcset`/`sizes` (or a CDN that picks by device DPR + viewport) so a phone never downloads a desktop hero. Use modern **formats** (AVIF/WebP with a JPEG fallback via `<picture>`), and **lazy-load** below-the-fold media (`loading=\"lazy\"` / `IntersectionObserver`) while **eagerly preloading the LCP image** so your largest-contentful-paint isn't deferred. Always **reserve dimensions** (width/height or aspect-ratio) to keep **CLS** at zero, and consider a **blur-up/LQIP** placeholder for perceived speed. An **image CDN** does on-the-fly resize/format/quality negotiation and edge-caches results. For **video**, don't ship one giant MP4 — use **adaptive bitrate streaming** (HLS/DASH) that switches quality to bandwidth, plus a poster frame, lazy player init, and preload only metadata. Account for **Save-Data**/`prefers-reduced-data` and slow connections by degrading quality.",
      pitfallsMarkdown: "- One huge image served to every device (no `srcset`).\n- No width/height → layout shift as images load (CLS).\n- Lazy-loading the LCP/hero image and tanking LCP.\n- Shipping a single large MP4 instead of adaptive streaming.\n- Ignoring AVIF/WebP and Save-Data hints.",
    },
    units: [
      { type: "concept", front: "Responsive images with srcset/sizes", back: "Provide multiple resolutions via `srcset` and tell the browser the rendered size via `sizes`; it picks the smallest sufficient file for the device DPR + viewport." },
      { type: "trigger", front: "Signal: bad LCP on an image-heavy page", back: "You're likely lazy-loading the hero. Eagerly load + `fetchpriority=\"high\"`/preload the LCP image; lazy-load only below-the-fold media." },
      { type: "concept", front: "Why reserve image dimensions?", back: "Without width/height or aspect-ratio the layout reflows when the image loads → cumulative layout shift (CLS). Reserving space keeps CLS at zero." },
      { type: "tradeoff", front: "Single MP4 vs adaptive bitrate (HLS/DASH)", back: "Single file: simple, but wastes bandwidth and stalls on slow links. ABR: server offers quality ladders, client switches to bandwidth — smooth playback at delivery/encoding complexity." },
    ],
    exercises: designPrompt(
      "design-media-gallery",
      "Design a high-performance media gallery / upload widget",
      "Design the frontend for a media-heavy gallery with an upload widget: responsive thumbnails, lazy-loading, format negotiation via an image CDN, LCP optimization, and a chunked/resumable upload flow with progress, retry, and client-side preview. Cover video playback with adaptive streaming.",
      "Mixed images + video. Users on phones with slow/metered connections. Uploads can be large and the connection can drop mid-upload. LCP and CLS must stay green.",
    ),
  },
]

export const feSystemDesignTrack: SeedTrack = {
  slug: "frontend-system-design",
  name: "Frontend System Design",
  kind: "mastery",
  blurb: "Design a complex UI/app; machine-coding builds.",
  modules: [
    { slug: "fe-design-foundations", name: "Foundations", phase: "intermediate" },
    { slug: "fe-design-architecture", name: "Architecture & Data", phase: "intermediate" },
    { slug: "fe-design-performance", name: "Performance & Resilience", phase: "advanced" },
    { slug: "fe-design-system-craft", name: "Systems, A11y & i18n", phase: "advanced" },
  ],
  competencies: attachResources(feDesignCompetencies, designResources),
}

const sysDesignCompetencies: SeedCompetency[] = [
  {
    slug: "sd-fundamentals",
    name: "Scaling Fundamentals",
    moduleSlug: "sd-foundations",
    description: "Load balancing, caching, replication, sharding, CAP.",
    lesson: {
      bodyMarkdown:
        "Senior distributed-systems design: start from requirements + back-of-envelope estimates, then layer load balancing, caching (CDN/app/db), DB choice (SQL vs NoSQL), replication, sharding, and queues. Reason explicitly about **CAP** tradeoffs, consistency models, and failure modes. Name bottlenecks and how you'd detect them. Have a repeatable structure: **(1)** clarify functional + non-functional requirements (scale, latency, consistency, availability targets), **(2)** estimate (QPS, storage, bandwidth), **(3)** sketch a high-level diagram, **(4)** drill into the bottleneck the interviewer cares about, **(5)** call out failure modes and how you'd observe them.",
      pitfallsMarkdown: "- Skipping requirements & estimates.\n- Hand-waving consistency and failure handling.\n- Designing for a scale nobody asked for (premature sharding).\n- No single 'spine' diagram — jumping between components with no shared picture.",
    },
    units: [
      { type: "tradeoff", front: "SQL vs NoSQL — the deciding question", back: "Access patterns + consistency needs: relational/transactional → SQL; high write throughput, flexible schema, horizontal scale → NoSQL." },
      { type: "concept", front: "CAP under a partition", back: "During a network partition you choose consistency (reject/stale-block) or availability (serve possibly-stale). No system escapes the tradeoff." },
      { type: "template", front: "The 5-step system design structure", back: "1) Clarify functional + non-functional requirements. 2) Estimate QPS/storage/bandwidth. 3) High-level diagram. 4) Deep-dive the bottleneck. 5) Failure modes + observability." },
    ],
    exercises: designPrompt(
      "design-url-shortener",
      "Design a URL shortener",
      "Design a URL shortener (e.g. bit.ly). Cover API, key generation, storage choice, read/write scaling, caching, and analytics.",
      "100M new URLs/month, read-heavy (100:1), low latency on redirect.",
    ),
  },
  {
    slug: "sd-caching",
    name: "Caching Strategies",
    moduleSlug: "sd-foundations",
    description: "Cache-aside/write-through, eviction, CDN, invalidation, stampede.",
    lesson: {
      bodyMarkdown:
        "Caching trades freshness and complexity for latency and load relief. Know the **patterns**: **cache-aside** (lazy — app checks cache, on miss reads DB and populates; simple, default), **read-through** (cache library fetches on miss), **write-through** (write to cache + DB synchronously — cache always fresh, slower writes), **write-behind** (write to cache, flush to DB async — fast but risks loss). The hard problem is **invalidation** — TTL expiry is simplest, explicit invalidation on write is freshest but easy to get wrong, and event-driven invalidation scales best. Plan **eviction** (LRU is the default; LFU for skewed popularity; FIFO rarely). Defend against failure modes: **thundering herd / cache stampede** (many misses hit the DB at once — fix with request coalescing/single-flight, lock-on-recompute, or early/probabilistic refresh), **hot keys** (replicate or shard the key), and a **cache outage** (don't let a cold cache melt the DB — add jitter to TTLs, circuit-break). Layer caches by **locality**: browser → **CDN/edge** (static + cacheable API responses) → app/in-memory → distributed (Redis/Memcached) → DB buffer cache.",
      pitfallsMarkdown: "- No invalidation plan → stale data forever or cache that never helps.\n- Cache stampede on a popular expired key melting the DB.\n- Uniform TTLs → synchronized mass expiry (add jitter).\n- Caching write-heavy/low-reuse data (negative hit rate, just overhead).\n- Treating the cache as the source of truth (write-behind loss on crash).",
    },
    units: [
      { type: "tradeoff", front: "Cache-aside vs write-through vs write-behind", back: "Cache-aside: app populates on miss — simple, default. Write-through: write cache+DB sync — always fresh, slower writes. Write-behind: write cache, flush async — fast, risks loss on crash." },
      { type: "concept", front: "Cache stampede / thundering herd", back: "A hot key expires and many concurrent misses hammer the DB at once. Mitigate with single-flight/request coalescing, a recompute lock, or probabilistic early refresh." },
      { type: "tradeoff", front: "LRU vs LFU eviction", back: "LRU: evict least-recently-used — good for temporal locality, default. LFU: evict least-frequently-used — better for skewed/long-lived popularity but slower to adapt to shifts." },
      { type: "concept", front: "Why add jitter to TTLs?", back: "Uniform TTLs make many keys expire at the same instant → synchronized stampede. Randomized jitter spreads expiries and smooths DB load." },
      { type: "tradeoff", front: "Cache invalidation: TTL vs explicit vs event-driven", back: "TTL: simplest, bounded staleness. Explicit on-write: freshest but easy to miss a path. Event-driven (CDC/pub-sub): scales, decoupled, but more infra." },
    ],
    exercises: designPrompt(
      "design-caching-layer",
      "Design the caching layer for a read-heavy API",
      "Design the multi-tier caching for a product catalog API (read-heavy, occasional writes). Specify the cache pattern, key design, TTL/invalidation, eviction, CDN vs app cache split, and how you handle stampede, hot keys, and a cache outage.",
      "100k+ RPS reads, ~99:1 read:write. Some products are far hotter than others. A cache node can die. Staleness up to ~60s is acceptable for most fields, but price must be near-fresh.",
    ),
  },
  {
    slug: "sd-load-balancing",
    name: "Load Balancing & Horizontal Scaling",
    moduleSlug: "sd-foundations",
    description: "LB algorithms, L4 vs L7, health checks, sticky sessions, autoscaling.",
    lesson: {
      bodyMarkdown:
        "Horizontal scaling means many stateless replicas behind a load balancer; the LB is how you distribute and survive failures. Choose the **layer**: **L4** (transport — fast, protocol-agnostic, routes by IP/port) vs **L7** (application — routes by path/header/cookie, can do TLS termination, retries, and content-based routing) at higher cost. Pick an **algorithm**: round-robin (uniform), least-connections (uneven request cost), weighted (heterogeneous hardware), or **consistent hashing** when you need stable key→node mapping (caches/shards) so adding a node remaps only ~1/N keys. **Health checks** eject bad nodes; **graceful drain** stops new traffic before shutdown. Prefer **stateless** services so any node can serve any request — push session state to a shared store (Redis) rather than relying on **sticky sessions**, which break load distribution and complicate failover. **Autoscaling** reacts to a signal (CPU, RPS, queue depth) with scale-out faster than scale-in and headroom for spikes; for global traffic add **DNS/anycast geo-routing** and multiple regions. Remember the LB itself must be HA (active-passive pair or anycast).",
      pitfallsMarkdown: "- Sticky sessions as a crutch for stateful nodes → uneven load + failover pain.\n- No health checks/drain → traffic to dead or starting nodes.\n- Scaling on CPU when the real signal is queue depth or RPS.\n- A single LB as a SPOF.\n- Modulo-hashing for shard placement → mass remap when a node is added.",
    },
    units: [
      { type: "tradeoff", front: "L4 vs L7 load balancing", back: "L4 (transport): fast, protocol-agnostic, routes by IP/port. L7 (application): routes by path/header/cookie, TLS termination, retries, content routing — richer but more overhead." },
      { type: "concept", front: "Why consistent hashing for shard/cache placement?", back: "Plain modulo remaps almost all keys when N changes. Consistent hashing remaps only ~1/N keys on add/remove, so caches/shards stay mostly warm." },
      { type: "tradeoff", front: "Sticky sessions vs stateless + shared store", back: "Sticky: pins a user to a node (simple session affinity) but skews load and breaks on failover. Stateless + shared session store: any node serves any request — scales and survives node loss." },
      { type: "concept", front: "Least-connections vs round-robin", back: "Round-robin: even rotation, assumes uniform cost. Least-connections: routes to the node with fewest in-flight requests — better when request costs vary widely." },
    ],
    exercises: designPrompt(
      "design-load-balancer",
      "Design the LB & autoscaling for a global API",
      "Design load balancing and horizontal scaling for a stateless API serving global traffic. Cover L4 vs L7 choice, the balancing algorithm, health checks + graceful drain, session/state handling, autoscaling signals, multi-region/geo-routing, and how the LB tier itself stays HA.",
      "Global users, spiky traffic (10x during events). Services must be stateless. p99 latency target. No single point of failure, including the LB.",
    ),
  },
  {
    slug: "sd-database-scaling",
    name: "Database Scaling",
    moduleSlug: "sd-data",
    description: "Replication, sharding, partitioning, indexing, SQL vs NoSQL deeper.",
    lesson: {
      bodyMarkdown:
        "Scale the database in this rough order: **read replicas** (offload reads to async followers; accept replication lag and read-your-writes anomalies), **partitioning/sharding** (split data across nodes when one box can't hold the data or write throughput). **Choose a shard key** that spreads load and matches your access pattern — a bad key creates **hot shards** and forces cross-shard scatter-gather queries. **Range partitioning** enables range scans but risks hotspots on monotonic keys (e.g. timestamps → all writes hit the last shard); **hash partitioning** spreads writes but kills range scans; **directory/lookup** adds a mapping layer for flexibility. Sharding costs you **cross-shard joins, distributed transactions, and rebalancing** — prefer denormalization and keeping related data co-located. Deeper **SQL vs NoSQL**: SQL gives ACID, joins, and strong consistency (scale via replicas + careful sharding like Vitess/Citus); NoSQL families fit patterns — **key-value** (caches, sessions), **document** (flexible aggregates), **wide-column** (huge write throughput, time-series — Cassandra), **graph** (relationship traversal). NoSQL trades joins/consistency for horizontal scale and demands you **model around queries** up front. Add **indexes** to match read paths (and pay write cost), and consider **CQRS/read models** when read and write shapes diverge.",
      pitfallsMarkdown: "- Sharding before replicas/indexes are exhausted (premature complexity).\n- A monotonic shard/partition key → one hot shard taking all writes.\n- Expecting cross-shard joins/transactions to be cheap.\n- Choosing NoSQL then querying it like SQL (ad-hoc joins/aggregates).\n- Replica reads everywhere, ignoring lag → read-your-writes bugs.",
    },
    units: [
      { type: "tradeoff", front: "Replication vs sharding — which first?", back: "Replicas first: offload reads, add redundancy (cost: replication lag, stale reads). Shard only when a single primary can't hold the data or absorb the write throughput — it adds cross-shard joins, distributed txns, rebalancing." },
      { type: "tradeoff", front: "Range vs hash partitioning", back: "Range: supports range scans, but monotonic keys (timestamps) create hotspots. Hash: spreads writes evenly, but no range scans. Directory: a lookup layer for flexibility at the cost of an extra hop." },
      { type: "concept", front: "What makes a good shard key?", back: "High cardinality, even access distribution, and aligned with the dominant query so most reads hit one shard. A bad key → hot shards + scatter-gather across all shards." },
      { type: "tradeoff", front: "NoSQL families — when each?", back: "Key-value: caches/sessions. Document: flexible aggregates. Wide-column (Cassandra): massive write throughput, time-series. Graph: relationship traversal. Model around the query — joins are not free." },
      { type: "concept", front: "Replication lag & read-your-writes", back: "Async replicas trail the primary. A user can write then read a stale replica and not see their change. Fix: read from primary after a write, or route a user's reads to a sufficiently-caught-up replica." },
    ],
    exercises: designPrompt(
      "design-db-scaling-chat",
      "Design the data store for a large chat app",
      "Design the database layer for a chat/messaging app (DMs + group channels, message history, search). Choose SQL vs NoSQL, the shard/partition key for messages, how you handle hot channels, read scaling for history, and the tradeoffs of cross-shard queries.",
      "Billions of messages, write-heavy, history must be retrievable and roughly time-ordered per channel. Some channels are massive (hot). Search over recent messages.",
    ),
  },
  {
    slug: "sd-consistency-models",
    name: "Consistency Models, CAP & PACELC",
    moduleSlug: "sd-data",
    description: "Strong vs eventual, linearizability, CAP, PACELC, quorums.",
    lesson: {
      bodyMarkdown:
        "Consistency is a spectrum, and the senior signal is matching the model to the requirement. **Strong consistency / linearizability**: every read sees the latest write, as if one copy — needed for balances, inventory, unique constraints; costs latency and availability. **Sequential / causal**: weaker but preserves ordering guarantees useful for collaboration. **Eventual consistency**: replicas converge given no new writes — fine for likes, feeds, view counts; cheap and highly available. **CAP** says under a network **partition** you must choose **consistency or availability** — but partitions are rare, so **PACELC** completes the picture: *else* (when there's no partition) you still trade **latency vs consistency** on every request. **Quorums** tune this: with N replicas, requiring R reads + W writes where **R + W > N** gives strong consistency; smaller R/W trades consistency for latency/availability. Related guarantees: **read-your-writes**, **monotonic reads**, and **idempotency** matter as much as the headline model. Cross-shard atomicity needs **distributed transactions** (2PC — blocking, slow) or a **saga** (compensating actions, eventually consistent) — usually prefer the saga.",
      pitfallsMarkdown: "- 'It's eventually consistent' as a hand-wave with no bound or anomaly analysis.\n- Strong consistency for everything → needless latency/availability cost.\n- Citing CAP but ignoring PACELC's latency-vs-consistency tradeoff in the common (no-partition) case.\n- 2PC across services for something a saga + idempotency would handle.\n- Forgetting read-your-writes for the user who just acted.",
    },
    units: [
      { type: "tradeoff", front: "Strong vs eventual consistency — when each?", back: "Strong: balances, inventory, uniqueness — read sees latest write, costs latency/availability. Eventual: likes, feeds, counts — replicas converge, cheap and highly available." },
      { type: "concept", front: "CAP vs PACELC", back: "CAP: under a Partition, choose Consistency or Availability. PACELC adds: Else (no partition), choose Latency or Consistency. Captures the everyday tradeoff CAP ignores." },
      { type: "concept", front: "Quorum: R + W > N", back: "With N replicas, if reads (R) + writes (W) exceed N, every read overlaps the latest write → strong consistency. Lower R/W trades consistency for latency/availability." },
      { type: "tradeoff", front: "2PC vs Saga for cross-service atomicity", back: "2PC: atomic but blocking, holds locks, fragile to coordinator failure. Saga: a sequence of local txns with compensating actions — non-blocking, eventually consistent, needs idempotency. Usually prefer the saga." },
      { type: "concept", front: "Read-your-writes & monotonic reads", back: "Read-your-writes: a user always sees their own update. Monotonic reads: a user never sees time go backwards. Both are often what 'consistency' practically means to a user, independent of the global model." },
    ],
    exercises: designPrompt(
      "design-consistency-inventory",
      "Design consistency for an e-commerce checkout/inventory",
      "Design the consistency model for an online store's inventory + checkout. Decide where you need strong consistency (stock decrement, payment, order creation) vs where eventual is fine (recommendations, recently-viewed), how you prevent overselling under concurrency, and how cross-service order placement stays atomic.",
      "Flash sales create extreme contention on hot SKUs. Must never oversell. Payment + order + inventory span services. Most catalog/browse traffic can tolerate staleness.",
    ),
  },
  {
    slug: "sd-message-queues",
    name: "Message Queues & Async Processing",
    moduleSlug: "sd-async",
    description: "Queues vs streams, delivery semantics, idempotency, DLQs, ordering.",
    lesson: {
      bodyMarkdown:
        "Async decoupling via a broker is how you absorb spikes, smooth load, and isolate failures. Know the two shapes: a **queue** (SQS/RabbitMQ — a message is consumed once by one of competing workers; great for work distribution) vs a **log/stream** (Kafka/Kinesis — an append-only, replayable, partitioned log multiple consumer groups read independently; great for event sourcing, fan-out, and reprocessing). **Delivery semantics**: *at-most-once* (may lose), *at-least-once* (may duplicate — the practical default), *exactly-once* (expensive/limited — usually faked via at-least-once + **idempotency**). Because duplicates and retries are normal, **make consumers idempotent** (dedup on a message/business key, or design operations that are naturally idempotent). **Ordering** is only guaranteed within a partition/key — pick a partition key so order-sensitive events for the same entity land in the same partition. Handle poison messages with **retries + backoff** and a **dead-letter queue** so one bad message doesn't block the queue. Watch **consumer lag** and **backpressure**; size for the spike, not the average. Use the **outbox pattern** to atomically write DB state + the event you publish, avoiding dual-write inconsistency.",
      pitfallsMarkdown: "- Assuming exactly-once and skipping idempotency → double-charges on retry.\n- Expecting global ordering from a partitioned log.\n- No DLQ → one poison message stalls the whole consumer.\n- Dual-write (DB then publish) with no outbox → events and state diverge on crash.\n- Synchronous request/response where a queue would decouple and absorb spikes.",
    },
    units: [
      { type: "tradeoff", front: "Queue vs log/stream (SQS vs Kafka)", back: "Queue: message consumed once by competing workers — work distribution. Log/stream: append-only, partitioned, replayable; many consumer groups read independently — fan-out, event sourcing, reprocessing." },
      { type: "concept", front: "At-least-once + idempotency", back: "Exactly-once is hard, so brokers default to at-least-once (possible duplicates). Make consumers idempotent (dedup on a key) so reprocessing a message is safe." },
      { type: "concept", front: "Where is message ordering guaranteed?", back: "Only within a single partition/key, not globally. Route order-sensitive events for the same entity to the same partition via the partition key." },
      { type: "concept", front: "Dead-letter queue (DLQ)", back: "After N failed retries, move a poison message to a DLQ so it stops blocking the queue; alert + inspect/replay it later." },
      { type: "concept", front: "Transactional outbox pattern", back: "Write business state and the to-be-published event into the same DB transaction (an outbox table); a relay publishes from the outbox. Avoids the dual-write problem where state commits but the event is lost." },
    ],
    exercises: designPrompt(
      "design-notification-system",
      "Design a notification system",
      "Design a system that delivers notifications (push, email, SMS, in-app) triggered by events across services. Cover the queue/stream topology, fan-out, delivery semantics + idempotency (no duplicate sends), retries/DLQ, user preferences/rate limits, and ordering where it matters.",
      "Millions of users, bursty event volume. A notification must not be sent twice. Channels have different reliability/latency. Respect per-user quiet hours and rate limits.",
    ),
  },
  {
    slug: "sd-rate-limiting",
    name: "Rate Limiting & Backpressure",
    moduleSlug: "sd-async",
    description: "Algorithms, distributed counters, throttling, load shedding.",
    lesson: {
      bodyMarkdown:
        "Rate limiting protects a service from abuse and overload and enforces fairness/quotas. Know the **algorithms**: **fixed window** (count per interval — simple but allows a 2x burst at the window edge), **sliding window log** (exact, but stores every timestamp — memory heavy), **sliding window counter** (approximation that smooths the edge — common default), **token bucket** (tokens refill at a steady rate, bucket allows bursts up to capacity — most flexible), **leaky bucket** (constant outflow — smooths to a fixed rate). **Token bucket** is the usual senior pick for its burst-friendliness. In a distributed setup, counters must be **shared** (Redis with atomic INCR/Lua, or coordinated via a central store) — per-instance counters let the real limit drift to N×. Return **429** with a `Retry-After`; rate-limit by an appropriate **key** (user, API key, IP, or tenant). **Backpressure** is the systemic cousin: when downstream can't keep up, propagate the signal upstream (bounded queues, blocking, `503`/shed) rather than buffering unboundedly until OOM. **Load shedding** drops or degrades low-priority work first to keep the system alive; pair with **circuit breakers** so a failing dependency fails fast instead of exhausting threads.",
      pitfallsMarkdown: "- Per-instance counters in a fleet → effective limit is N× intended.\n- Fixed window allowing a double burst across the boundary.\n- Unbounded queues 'absorbing' load until OOM instead of backpressure.\n- No `Retry-After`/429 semantics → clients hammer harder.\n- Shedding randomly instead of by priority.",
    },
    units: [
      { type: "tradeoff", front: "Token bucket vs leaky bucket", back: "Token bucket: tokens refill at a rate, bucket allows bursts up to capacity — flexible, burst-friendly. Leaky bucket: constant drain → smooths to a fixed output rate, no bursts." },
      { type: "concept", front: "Fixed vs sliding window", back: "Fixed window: count per interval — simple but allows ~2x burst at the boundary. Sliding window (log = exact/heavy; counter = approx/cheap) smooths the boundary effect." },
      { type: "concept", front: "Distributed rate limiting", back: "Counters must be shared (atomic Redis INCR/Lua), not per-instance — otherwise the real limit becomes N× the intended one across N nodes." },
      { type: "concept", front: "Backpressure vs unbounded buffering", back: "Backpressure propagates 'slow down' upstream via bounded queues/blocking/503s. Unbounded buffering just delays the failure until memory exhaustion (OOM)." },
      { type: "tradeoff", front: "Load shedding & circuit breakers", back: "Shed low-priority work first to stay alive under overload. A circuit breaker trips on a failing dependency to fail fast, protecting threads from piling up on timeouts." },
    ],
    exercises: designPrompt(
      "design-rate-limiter",
      "Design a distributed rate limiter",
      "Design a rate limiter for a public API gateway. Choose the algorithm, the limit key(s), where the distributed counter lives, how it stays consistent and low-latency across many gateway nodes, the response contract (429/Retry-After), and how it interacts with backpressure/load shedding when the backend is overloaded.",
      "Tens of thousands of RPS across many gateway nodes. Per-API-key and per-IP limits. Counter check must add minimal latency. Limits must hold globally, not per-node. Backend may itself get overloaded.",
    ),
  },
  {
    slug: "sd-api-design",
    name: "API Design (REST / gRPC / GraphQL)",
    moduleSlug: "sd-async",
    description: "Protocol choice, versioning, pagination, idempotency, errors.",
    lesson: {
      bodyMarkdown:
        "Pick the API style by consumer and shape. **REST**: resource-oriented over HTTP, cacheable, ubiquitous, great for public/CRUD APIs — but over/under-fetching and chatty for nested data. **GraphQL**: client specifies exactly the fields it needs (kills over/under-fetch, one round trip for nested graphs), great for many clients with diverging needs — but caching is harder, you must guard against expensive/N+1 queries (dataloader, depth/cost limits). **gRPC**: binary Protobuf over HTTP/2, contract-first, low-latency, streaming — ideal for **internal service-to-service**, less so for browsers. Cross-cutting concerns matter more than the protocol: **versioning** (URI `/v2`, header, or additive/backward-compatible evolution — prefer never breaking), **pagination** (cursor over offset for stability), **idempotency** (`Idempotency-Key` on POST so retries don't double-create), **error contracts** (consistent codes + machine-readable bodies), **partial failure** and **rate limit/auth** semantics. Design for **backward compatibility**: add fields, don't repurpose them; make new fields optional.",
      pitfallsMarkdown: "- GraphQL with no query-cost/depth limits → a single query melts the DB.\n- gRPC exposed directly to browsers (needs a proxy/grpc-web).\n- Breaking changes pushed without versioning or deprecation.\n- POST with no idempotency key → retries double-create.\n- Inconsistent/leaky error formats clients can't program against.",
    },
    units: [
      { type: "tradeoff", front: "REST vs GraphQL vs gRPC", back: "REST: resource CRUD, cacheable, public APIs. GraphQL: client picks fields, no over/under-fetch, many diverse clients — harder caching/cost control. gRPC: binary, fast, streaming — internal service-to-service." },
      { type: "concept", front: "Why idempotency keys on writes?", back: "Networks retry. An `Idempotency-Key` lets the server dedup a retried POST so a double-submit doesn't create two orders/charges." },
      { type: "concept", front: "GraphQL's big risk in design rounds", back: "Over-fetching is solved, but a deep/expensive client query can N+1 the DB. Mitigate with dataloaders (batching), depth/cost limits, and persisted queries." },
      { type: "tradeoff", front: "API versioning approaches", back: "URI (/v2): explicit, cache-friendly, but forks. Header/media-type: cleaner URLs, less visible. Best: evolve additively (new optional fields, never repurpose) so you rarely need a new version." },
    ],
    exercises: designPrompt(
      "design-payments-api",
      "Design a payments API",
      "Design the public API for a payments service (create charge, refund, list transactions, webhooks). Choose the protocol, define the resource/endpoint shape, idempotency for charge creation, pagination for transaction history, the error contract, versioning strategy, and webhook delivery semantics.",
      "Public-facing, used by external developers. Charges must never double-execute on client retry. Transaction history can be huge. Webhooks must be reliably delivered and verifiable. API must evolve without breaking integrators.",
    ),
  },
  {
    slug: "sd-observability",
    name: "Observability",
    moduleSlug: "sd-ops",
    description: "Metrics, logs, traces, SLIs/SLOs, alerting, the RED/USE methods.",
    lesson: {
      bodyMarkdown:
        "You can't operate what you can't see — senior designs say *how they'd know it's healthy and how they'd debug it*. The **three pillars**: **metrics** (cheap, aggregatable numeric time-series for dashboards/alerts — but no per-request detail), **logs** (rich, high-cardinality events for forensic debugging — expensive at volume, sample/structure them), **traces** (a request's path across services with timing per hop — essential for latency debugging in microservices; propagate a **trace/correlation id**). Frame metrics with a method: **RED** (Rate, Errors, Duration) for request-driven services; **USE** (Utilization, Saturation, Errors) for resources. Define **SLIs** (what you measure — e.g. p99 latency, error rate, availability), set **SLOs** (the target — '99.9% of reads < 200ms'), and derive an **error budget** that governs how aggressively you ship. **Alert on symptoms** (SLO burn, user-facing errors) not raw causes (high CPU), and alert on **rate of change/burn rate** to avoid noise. Watch **percentiles, not averages** (the mean hides the p99 pain). Add **health checks** (liveness vs readiness) and structured, correlatable logs.",
      pitfallsMarkdown: "- Averages instead of percentiles → p99 pain invisible.\n- Alerting on causes (CPU) not symptoms (SLO burn) → noisy, misses real issues.\n- No distributed tracing → microservice latency is unattributable.\n- Logging everything unstructured at full volume → cost + un-searchable.\n- Liveness and readiness conflated → restarts that don't fix, or traffic to not-ready pods.",
    },
    units: [
      { type: "concept", front: "The three pillars of observability", back: "Metrics: cheap aggregate time-series for dashboards/alerts. Logs: rich high-cardinality events for forensic debugging. Traces: a request's path + timing across services. Correlate them with a trace id." },
      { type: "concept", front: "RED vs USE method", back: "RED (Rate, Errors, Duration): for request-driven services. USE (Utilization, Saturation, Errors): for resources (CPU, disk, queues). Use both lenses." },
      { type: "concept", front: "SLI / SLO / error budget", back: "SLI: the measured signal (p99 latency, error rate). SLO: the target ('99.9% < 200ms'). Error budget: the allowed failure (1 − SLO) that governs release pace." },
      { type: "tradeoff", front: "Alert on symptoms vs causes", back: "Alert on user-facing symptoms (SLO burn, error rate) — actionable, fewer false alarms. Cause-based alerts (high CPU) are noisy and may not reflect user impact." },
      { type: "concept", front: "Liveness vs readiness probes", back: "Liveness: is the process alive? (fail → restart). Readiness: can it serve traffic now? (fail → pull from LB, don't restart). Conflating them causes restart loops or traffic to cold pods." },
    ],
    exercises: designPrompt(
      "design-observability-microservices",
      "Design observability for a microservices platform",
      "Design the observability stack for a platform of ~30 microservices. Cover the metrics/logs/traces pipeline, trace-id propagation, the SLIs/SLOs you'd set for a key user flow, your alerting strategy (symptom-based, burn-rate), dashboards (RED/USE), and how an on-call engineer debugs a p99 latency regression end-to-end.",
      "~30 services, requests fan out across many hops. On-call must localize a latency/error regression fast. Log volume is huge (cost-sensitive). Need actionable, low-noise alerts tied to user impact.",
    ),
  },
  {
    slug: "sd-estimation",
    name: "Back-of-Envelope Estimation",
    moduleSlug: "sd-foundations",
    description: "QPS, storage, bandwidth, latency numbers, capacity planning.",
    lesson: {
      bodyMarkdown:
        "Estimation grounds a design in reality and exposes the real bottleneck — interviewers expect it early. Work from **DAU → requests/day → QPS**: divide a daily count by ~**86,400 s** (≈10^5) for average QPS, then multiply by a **peak factor** (~2–10x) for peak. Memorize anchor numbers: **1 day ≈ 86,400 s ≈ 10^5**, a year ≈ 3×10^7 s; powers of ten for data (KB/MB/GB/TB/PB); and the **latency ladder** — memory read ~100 ns, SSD ~100 µs, network round-trip within a datacenter ~0.5 ms, disk seek ~10 ms, cross-continent RTT ~150 ms. **Storage**: items × size × retention × replication factor. **Bandwidth**: QPS × payload size. Then sanity-check: does this fit on one machine (~64–256 GB RAM, tens of thousands of QPS) or force sharding/caching? Round aggressively to powers of ten — the goal is the **order of magnitude** that determines architecture, not precision. State assumptions out loud so the interviewer can correct your inputs.",
      pitfallsMarkdown: "- No estimation at all → designing blind, missing the real bottleneck.\n- False precision (372,914 QPS) instead of 'order ~10^5'.\n- Forgetting peak factor and replication/retention multipliers in storage.\n- Not relating the number back to a decision ('so it won't fit on one box → shard').\n- Silent assumptions the interviewer can't correct.",
    },
    units: [
      { type: "fact", front: "Seconds in a day (for QPS math)", back: "~86,400 ≈ 10^5. So average QPS ≈ daily requests / 10^5. Multiply by a 2–10x peak factor for peak QPS." },
      { type: "fact", front: "The latency ladder (orders of magnitude)", back: "Memory ~100 ns; SSD read ~100 µs; same-DC network RTT ~0.5 ms; disk seek ~10 ms; cross-continent RTT ~150 ms. Each step is a different design constraint." },
      { type: "template", front: "Storage estimate formula", back: "items × bytes/item × retention × replication factor. Then compare to single-node capacity to decide shard vs not." },
      { type: "concept", front: "Why round to orders of magnitude?", back: "Architecture is decided by 10^5 vs 10^8 QPS, not 372k vs 410k. Round aggressively; precision is noise, the magnitude picks the design." },
    ],
    exercises: designPrompt(
      "design-estimation-drill",
      "Capacity-estimate a photo-sharing service",
      "Do the back-of-envelope estimation for a photo-sharing service: from DAU, derive uploads/sec and views/sec (peak), storage/year (with replication + retention), and read bandwidth. Then state the architectural decisions your numbers force (sharding, CDN, cache hit ratio needed).",
      "100M DAU, each views ~50 photos/day and uploads ~2/day. Avg photo ~2 MB (plus thumbnails). 3x replication, multi-year retention. Show your assumptions and round to orders of magnitude.",
    ),
  },
]

export const generalSystemDesignTrack: SeedTrack = {
  slug: "general-system-design",
  name: "General System Design",
  kind: "mastery",
  blurb: "Distributed-systems design at a senior bar.",
  modules: [
    { slug: "sd-foundations", name: "Foundations", phase: "intermediate" },
    { slug: "sd-data", name: "Data & Consistency", phase: "advanced" },
    { slug: "sd-async", name: "Async, APIs & Limits", phase: "advanced" },
    { slug: "sd-ops", name: "Operability", phase: "advanced" },
  ],
  competencies: attachResources(sysDesignCompetencies, designResources),
}
