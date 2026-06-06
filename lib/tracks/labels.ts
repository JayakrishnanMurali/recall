/** Readable labels for track slugs (acronyms cased properly). Shared by the
 *  readiness surfaces so blockers read "DSA" / "FE System Design", not "Dsa". */
const TRACK_LABELS: Record<string, string> = {
  dsa: "DSA",
  "javascript-internals": "JavaScript",
  "react-internals": "React",
  "browser-internals": "Browser",
  "frontend-performance": "Performance",
  "frontend-system-design": "FE System Design",
  "general-system-design": "System Design",
  behavioral: "Behavioral",
  resume: "Resume",
  networking: "Networking",
  "mock-interviews": "Mocks",
}

export function trackLabel(slug: string): string {
  return (
    TRACK_LABELS[slug] ??
    slug
      .split("-")
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(" ")
  )
}
