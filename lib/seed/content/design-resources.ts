import type { SeedResource } from "../shape"

/**
 * Curated "Go deeper" resources for the system-design tracks (Frontend System
 * Design + General System Design), keyed by competency slug. Includes seminal
 * research papers where one genuinely applies (Bigtable, Spanner, Kafka, Dapper).
 * Every URL is hand-verified to resolve (WebFetch-confirmed) — a missing resource
 * beats a wrong one.
 */
export const designResources: Record<string, SeedResource[]> = {
  // ── Frontend system design ────────────────────────────────────────────────
  "fe-component-architecture": [
    { kind: "article", label: "react.dev — Thinking in React", url: "https://react.dev/learn/thinking-in-react" },
    { kind: "article", label: "patterns.dev — Compound Pattern", url: "https://patterns.dev/react/compound-pattern" },
    { kind: "article", label: "patterns.dev — Render Props Pattern", url: "https://patterns.dev/react/render-props-pattern" },
  ],
  "fe-rendering-strategy": [
    { kind: "article", label: "web.dev — Rendering on the Web (CSR/SSR/SSG/streaming)", url: "https://web.dev/articles/rendering-on-the-web" },
  ],
  "fe-state-management": [
    { kind: "docs", label: "TanStack Query — server-state overview", url: "https://tanstack.com/query/latest/docs/framework/react/overview" },
    { kind: "docs", label: "Redux — Three Principles", url: "https://redux.js.org/understanding/thinking-in-redux/three-principles" },
    { kind: "docs", label: "react.dev — Managing State", url: "https://react.dev/learn/managing-state" },
  ],
  "fe-realtime-updates": [
    { kind: "docs", label: "MDN — WebSockets API", url: "https://developer.mozilla.org/en-US/docs/Web/API/WebSockets_API" },
    { kind: "docs", label: "MDN — Using Server-Sent Events", url: "https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events" },
    { kind: "article", label: "Ably — WebSockets vs SSE", url: "https://ably.com/blog/websockets-vs-sse" },
  ],
  "fe-pagination-virtualization": [
    { kind: "article", label: "patterns.dev — List Virtualization", url: "https://patterns.dev/vanilla/virtual-lists" },
  ],
  "fe-offline-pwa": [
    { kind: "docs", label: "web.dev — Service Workers (Learn PWA)", url: "https://web.dev/learn/pwa/service-workers" },
  ],
  "fe-design-systems": [
    { kind: "article", label: "Nielsen Norman Group — Design Systems 101", url: "https://www.nngroup.com/articles/design-systems-101/" },
    { kind: "article", label: "Brad Frost — Atomic Design (Ch. 2)", url: "https://atomicdesign.bradfrost.com/chapter-2/" },
  ],
  "fe-accessibility-i18n": [
    { kind: "docs", label: "web.dev — Learn Accessibility", url: "https://web.dev/learn/accessibility" },
    { kind: "docs", label: "W3C WAI — Introduction to Web Accessibility", url: "https://www.w3.org/WAI/fundamentals/accessibility-intro/" },
    { kind: "docs", label: "MDN — Intl API (internationalization)", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl" },
  ],
  "fe-resilient-states": [
    { kind: "docs", label: "react.dev — Error Boundaries (React.Component)", url: "https://react.dev/reference/react/Component" },
    { kind: "article", label: "Nielsen Norman Group — Skeleton Screens", url: "https://www.nngroup.com/articles/skeleton-screens/" },
  ],
  "fe-media-delivery": [
    { kind: "article", label: "web.dev — Image CDNs", url: "https://web.dev/articles/image-cdns" },
    { kind: "article", label: "web.dev — Serve Responsive Images", url: "https://web.dev/articles/serve-responsive-images" },
  ],

  // ── General system design ─────────────────────────────────────────────────
  "sd-fundamentals": [
    { kind: "docs", label: "AWS — Overview of Amazon Web Services (whitepaper)", url: "https://docs.aws.amazon.com/whitepapers/latest/aws-overview/introduction.html" },
    { kind: "article", label: "Martin Fowler & James Lewis — Microservices", url: "https://martinfowler.com/articles/microservices.html" },
  ],
  "sd-caching": [
    { kind: "article", label: "Amazon Builders' Library — Caching challenges & strategies", url: "https://aws.amazon.com/builders-library/caching-challenges-and-strategies/" },
    { kind: "article", label: "Martin Fowler — CQRS", url: "https://martinfowler.com/bliki/CQRS.html" },
  ],
  "sd-load-balancing": [
    { kind: "article", label: "Amazon Builders' Library — Load shedding to avoid overload", url: "https://aws.amazon.com/builders-library/using-load-shedding-to-avoid-overload/" },
    { kind: "article", label: "Amazon Builders' Library — Shuffle-sharding", url: "https://aws.amazon.com/builders-library/workload-isolation-using-shuffle-sharding/" },
    { kind: "docs", label: "F5 — What is a load balancer?", url: "https://www.f5.com/glossary/load-balancer" },
  ],
  "sd-database-scaling": [
    { kind: "docs", label: "MongoDB Manual — Sharding", url: "https://www.mongodb.com/docs/manual/sharding/" },
    { kind: "paper", label: "Google — Bigtable: A Distributed Storage System", url: "https://research.google/pubs/bigtable-a-distributed-storage-system-for-structured-data/" },
  ],
  "sd-consistency-models": [
    { kind: "article", label: "Eric Brewer — CAP Twelve Years Later (InfoQ)", url: "https://www.infoq.com/articles/cap-twelve-years-later-how-the-rules-have-changed/" },
    { kind: "paper", label: "Google — Spanner: Globally-Distributed Database", url: "https://research.google/pubs/spanner-googles-globally-distributed-database/" },
    { kind: "docs", label: "Jepsen — Consistency models reference", url: "https://jepsen.io/consistency" },
  ],
  "sd-message-queues": [
    { kind: "paper", label: "Kafka: a Distributed Messaging System for Log Processing", url: "https://notes.stephenholiday.com/Kafka.pdf" },
    { kind: "docs", label: "Apache Kafka — Documentation", url: "https://kafka.apache.org/documentation/" },
  ],
  "sd-rate-limiting": [
    { kind: "article", label: "Stripe — Scaling your API with rate limiters", url: "https://stripe.com/blog/rate-limiters" },
    { kind: "article", label: "Amazon Builders' Library — Timeouts, retries & backoff with jitter", url: "https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/" },
  ],
  "sd-api-design": [
    { kind: "docs", label: "gRPC — Introduction", url: "https://grpc.io/docs/what-is-grpc/introduction/" },
    { kind: "article", label: "AWS — GraphQL vs REST", url: "https://aws.amazon.com/compare/the-difference-between-graphql-and-rest/" },
    { kind: "article", label: "Martin Fowler — Richardson Maturity Model", url: "https://martinfowler.com/articles/richardsonMaturityModel.html" },
  ],
  "sd-observability": [
    { kind: "docs", label: "OpenTelemetry — Observability primer", url: "https://opentelemetry.io/docs/concepts/observability-primer/" },
    { kind: "paper", label: "Google — Dapper: Large-Scale Distributed Tracing", url: "https://research.google/pubs/dapper-a-large-scale-distributed-systems-tracing-infrastructure/" },
    { kind: "docs", label: "Google SRE Book — Service Level Objectives (Ch. 4)", url: "https://sre.google/sre-book/service-level-objectives/" },
  ],
  "sd-estimation": [
    { kind: "article", label: "High Scalability — Back-of-the-envelope calculations", url: "https://highscalability.com/google-pro-tip-use-back-of-the-envelope-calculations-to-choo/" },
  ],
}
