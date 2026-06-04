import {
  getSingletonHighlighter,
  type Highlighter,
  type ThemeRegistration,
} from "shiki"
import { palette } from "./tokens"

/**
 * A TextMate theme built from {@link palette} so static code blocks render in
 * the exact same emerald system as the live Monaco editor (PRD §13).
 */
export const recallShikiTheme: ThemeRegistration = {
  name: "recall-emerald",
  type: "dark",
  colors: {
    "editor.background": palette.codeBackground,
    "editor.foreground": palette.codeForeground,
  },
  settings: [
    {
      settings: {
        background: palette.codeBackground,
        foreground: palette.codeForeground,
      },
    },
    {
      scope: ["comment", "punctuation.definition.comment"],
      settings: { foreground: palette.foregroundDim, fontStyle: "italic" },
    },
    {
      scope: [
        "keyword",
        "storage",
        "storage.type",
        "keyword.control",
        "keyword.operator.new",
        "variable.language",
      ],
      settings: { foreground: palette.accent },
    },
    {
      scope: ["entity.name.function", "support.function", "meta.function-call"],
      settings: { foreground: palette.accentBright },
    },
    {
      scope: ["string", "string.template", "constant.character.escape"],
      settings: { foreground: "#a8d8c4" },
    },
    {
      scope: ["constant.numeric", "constant.language", "keyword.other.unit"],
      settings: { foreground: palette.blue },
    },
    {
      scope: ["entity.name.type", "support.type", "support.class", "entity.name.class"],
      settings: { foreground: "#7ce0bf" },
    },
    {
      scope: ["variable", "variable.parameter", "meta.definition.variable"],
      settings: { foreground: palette.foreground },
    },
    {
      scope: ["punctuation", "meta.brace", "keyword.operator"],
      settings: { foreground: palette.foregroundMuted },
    },
  ],
}

export const RECALL_CODE_LANGUAGES = [
  "javascript",
  "typescript",
  "jsx",
  "tsx",
] as const

let highlighterPromise: Promise<Highlighter> | null = null

/** Cached singleton highlighter — loads the theme + JS/TS grammars once. */
function loadHighlighter(): Promise<Highlighter> {
  if (!highlighterPromise) {
    highlighterPromise = getSingletonHighlighter({
      themes: [recallShikiTheme],
      langs: [...RECALL_CODE_LANGUAGES],
    })
  }
  return highlighterPromise
}

export async function highlightCode(
  code: string,
  language: (typeof RECALL_CODE_LANGUAGES)[number] = "javascript",
): Promise<string> {
  const highlighter = await loadHighlighter()
  return highlighter.codeToHtml(code, {
    lang: language,
    theme: recallShikiTheme.name!,
  })
}
