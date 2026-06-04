/**
 * The single source of truth for Recall's emerald palette (PRD §13).
 *
 * Every themed surface — Tailwind tokens (globals.css), the Shiki code theme,
 * and the Monaco editor theme — derives from these hex values so an accent
 * change here propagates everywhere. Keep this file framework-agnostic: plain
 * hex strings only, no imports.
 */
export const palette = {
  background: "#08090a",
  backgroundElevated: "#0f1110",
  card: "#111413",
  border: "#1d211f",
  borderStrong: "#272c29",
  foreground: "#eef0ee",
  foregroundMuted: "#9ba39e",
  foregroundDim: "#697069",
  accent: "#34d399",
  accentBright: "#10d9a3",
  accentDeep: "#059669",
  green: "#34d399",
  amber: "#e0b341",
  red: "#f4685e",
  blue: "#4f9cf9",
  /** Slightly off-black surface reserved for code blocks / editor. */
  codeBackground: "#0c0f0e",
  codeForeground: "#b9c2bd",
} as const

/** Emerald gradient used for the top loader, streak flame, and focus glows. */
export const accentGradient =
  "linear-gradient(90deg,#059669,#10d9a3 45%,#34d399 100%)"

export type PaletteToken = keyof typeof palette
