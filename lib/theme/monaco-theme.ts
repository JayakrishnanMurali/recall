import { palette } from "./tokens"

/**
 * The live editor theme, built from the same {@link palette} as the Shiki
 * static-code theme so the Monaco editor and rendered snippets read as one
 * system (PRD §13). Registered by the Solve workbench once Monaco mounts.
 *
 * Monaco rule/color foregrounds are hex WITHOUT the leading "#".
 */
const hex = (token: string) => token.replace("#", "")

/** Minimal shape of the Monaco namespace we need — avoids importing the
 *  not-yet-installed `monaco-editor` package at build time. */
interface MonacoThemeApi {
  editor: {
    defineTheme: (name: string, theme: RecallMonacoTheme) => void
  }
}

export interface RecallMonacoTheme {
  base: "vs-dark"
  inherit: boolean
  rules: { token: string; foreground?: string; fontStyle?: string }[]
  colors: Record<string, string>
}

export const RECALL_MONACO_THEME_NAME = "recall-emerald"

export const recallMonacoTheme: RecallMonacoTheme = {
  base: "vs-dark",
  inherit: true,
  rules: [
    { token: "comment", foreground: hex(palette.foregroundDim), fontStyle: "italic" },
    { token: "keyword", foreground: hex(palette.accent) },
    { token: "storage", foreground: hex(palette.accent) },
    { token: "string", foreground: "a8d8c4" },
    { token: "number", foreground: hex(palette.blue) },
    { token: "type", foreground: "7ce0bf" },
    { token: "function", foreground: hex(palette.accentBright) },
    { token: "identifier", foreground: hex(palette.foreground) },
    { token: "delimiter", foreground: hex(palette.foregroundMuted) },
  ],
  colors: {
    "editor.background": palette.codeBackground,
    "editor.foreground": palette.codeForeground,
    "editorLineNumber.foreground": "#3a423d",
    "editorLineNumber.activeForeground": palette.foregroundMuted,
    "editorCursor.foreground": palette.accent,
    "editor.selectionBackground": palette.border,
    "editor.lineHighlightBackground": palette.backgroundElevated,
    "editorIndentGuide.background1": palette.border,
    "editorWidget.background": palette.card,
    "editorWidget.border": palette.border,
    "editor.findMatchHighlightBackground": "#34d39933",
    "scrollbarSlider.background": "#272c2980",
  },
}

/** Call inside Monaco's `beforeMount`/`onMount` to register the theme. */
export function defineRecallMonacoTheme(monaco: MonacoThemeApi): void {
  monaco.editor.defineTheme(RECALL_MONACO_THEME_NAME, recallMonacoTheme)
}
