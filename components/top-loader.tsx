"use client"

import NextTopLoader from "nextjs-toploader"
import { palette } from "@/lib/theme/tokens"

/**
 * The single loading affordance in Recall (PRD §13): a 3px emerald bar at the
 * top of the viewport that animates on route changes and fades on completion.
 * No skeletons, no spinners anywhere else.
 */
export function TopLoader() {
  return (
    <NextTopLoader
      color={palette.accent}
      height={3}
      shadow={`0 0 8px ${palette.accentBright}, 0 0 4px ${palette.accent}`}
      showSpinner={false}
      speed={250}
      easing="ease"
    />
  )
}
