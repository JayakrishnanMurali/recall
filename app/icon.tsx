import { ImageResponse } from "next/og"

/**
 * Favicon — the Recall "R" mark, rasterized server-side so it renders identically
 * everywhere. Mirrors the sidebar logo (components/app-shell/app-sidebar.tsx): a
 * bold emerald "R" (--primary #34d399) on the app's dark tile, rounded like the
 * in-app mark. Replaces the default create-next-app favicon.
 */
export const size = { width: 32, height: 32 }
export const contentType = "image/png"

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#0c0f0e",
          color: "#34d399",
          fontSize: 23,
          fontWeight: 700,
          fontFamily: "sans-serif",
          borderRadius: 8,
        }}
      >
        R
      </div>
    ),
    { ...size },
  )
}
