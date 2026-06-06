/**
 * Design tracks (PRD v3 §05 tracks 5–6). Lessons build the schema; `design-prompt`
 * exercises are proven via the clipboard design grader (PRD §04). Foundation
 * depth — competency + lesson + a prompt each; grows in P1 (§14). Authored.
 */
import type { SeedCompetency, SeedTrack } from "../shape"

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
        "Frontend system design is scored on: clarifying requirements, a sensible **component model**, **data flow** (where state lives, server vs client, caching), **tradeoffs** (rendering strategy, optimistic updates), **performance** (virtualisation, pagination), and **scale/edge cases** (offline, errors, a11y). Drive ownership of state down to the lowest common ancestor; lift only what's shared.",
      pitfallsMarkdown: "- Jumping to components before pinning requirements.\n- Ignoring loading/error/empty states and a11y.",
    },
    units: [
      { type: "tradeoff", front: "Where should a piece of state live?", back: "At the lowest common ancestor of everything that reads it; co-locate, lift only what's shared, keep server state in a cache layer." },
      { type: "concept", front: "The dimensions a FE design answer is scored on", back: "Requirements, component model, data flow, tradeoffs, performance, scale/edge cases." },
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
        "Pick rendering by the content's needs: **SSG** for static/marketing, **SSR** for dynamic+SEO+fast first paint, **CSR** for app-shell dashboards behind auth, **streaming SSR** to send shell early and hydrate progressively. The axes are TTFB, SEO, interactivity latency, and server cost.",
      pitfallsMarkdown: "- CSR for SEO-critical content.\n- SSR everything and pay server cost where SSG would do.",
    },
    units: [
      { type: "tradeoff", front: "CSR vs SSR vs streaming — when each?", back: "CSR: auth'd app shells, no SEO. SSR: dynamic + SEO + fast first paint. Streaming: send shell early, hydrate progressively. SSG: static content." },
    ],
    exercises: designPrompt(
      "design-rendering-ecommerce",
      "Choose a rendering strategy for an e-commerce site",
      "Recommend a rendering strategy for an e-commerce site (home, category, product, cart, checkout). Justify per route against SEO, TTFB, interactivity, and server cost.",
      "SEO matters for product/category pages. Checkout is auth'd and dynamic.",
    ),
  },
]

export const feSystemDesignTrack: SeedTrack = {
  slug: "frontend-system-design",
  name: "Frontend System Design",
  kind: "mastery",
  blurb: "Design a complex UI/app; machine-coding builds.",
  modules: [{ slug: "fe-design-foundations", name: "Foundations", phase: "intermediate" }],
  competencies: feDesignCompetencies,
}

const sysDesignCompetencies: SeedCompetency[] = [
  {
    slug: "sd-fundamentals",
    name: "Scaling Fundamentals",
    moduleSlug: "sd-foundations",
    description: "Load balancing, caching, replication, sharding, CAP.",
    lesson: {
      bodyMarkdown:
        "Senior distributed-systems design: start from requirements + back-of-envelope estimates, then layer load balancing, caching (CDN/app/db), DB choice (SQL vs NoSQL), replication, sharding, and queues. Reason explicitly about **CAP** tradeoffs, consistency models, and failure modes. Name bottlenecks and how you'd detect them.",
      pitfallsMarkdown: "- Skipping requirements & estimates.\n- Hand-waving consistency and failure handling.",
    },
    units: [
      { type: "tradeoff", front: "SQL vs NoSQL — the deciding question", back: "Access patterns + consistency needs: relational/transactional → SQL; high write throughput, flexible schema, horizontal scale → NoSQL." },
      { type: "concept", front: "CAP under a partition", back: "During a network partition you choose consistency (reject/stale-block) or availability (serve possibly-stale). No system escapes the tradeoff." },
    ],
    exercises: designPrompt(
      "design-url-shortener",
      "Design a URL shortener",
      "Design a URL shortener (e.g. bit.ly). Cover API, key generation, storage choice, read/write scaling, caching, and analytics.",
      "100M new URLs/month, read-heavy (100:1), low latency on redirect.",
    ),
  },
]

export const generalSystemDesignTrack: SeedTrack = {
  slug: "general-system-design",
  name: "General System Design",
  kind: "mastery",
  blurb: "Distributed-systems design at a senior bar.",
  modules: [{ slug: "sd-foundations", name: "Foundations", phase: "intermediate" }],
  competencies: sysDesignCompetencies,
}
