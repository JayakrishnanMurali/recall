"use client"

import Editor, { type BeforeMount } from "@monaco-editor/react"
import {
  defineRecallMonacoTheme,
  RECALL_MONACO_THEME_NAME,
} from "@/lib/theme/monaco-theme"

interface CodeEditorProps {
  value: string
  onChange: (value: string) => void
  fontSize: number
  tabWidth: number
  minimap: boolean
  wordWrap: boolean
}

/**
 * The live Monaco editor (JS only, PRD §08/§12), registered with the shared
 * emerald theme so it matches the static Shiki code blocks. Loading state is a
 * bare themed surface — no spinner/skeleton (PRD §13).
 */
export function CodeEditor({
  value,
  onChange,
  fontSize,
  tabWidth,
  minimap,
  wordWrap,
}: CodeEditorProps) {
  const beforeMount: BeforeMount = (monaco) => {
    defineRecallMonacoTheme(monaco)
  }

  return (
    <Editor
      language="javascript"
      theme={RECALL_MONACO_THEME_NAME}
      value={value}
      onChange={(next) => onChange(next ?? "")}
      beforeMount={beforeMount}
      loading={<div className="size-full bg-[#0c0f0e]" />}
      options={{
        fontSize,
        tabSize: tabWidth,
        minimap: { enabled: minimap },
        wordWrap: wordWrap ? "on" : "off",
        fontFamily: "var(--font-geist-mono), ui-monospace, SFMono-Regular, Menlo, monospace",
        // Ligatures off: the merged ==/-- glyphs mis-measure and overlap text.
        fontLigatures: false,
        automaticLayout: true,
        scrollBeyondLastLine: false,
        padding: { top: 14, bottom: 14 },
        smoothScrolling: true,
        renderLineHighlight: "line",
        cursorBlinking: "smooth",
        fixedOverflowWidgets: true,
        scrollbar: { verticalScrollbarSize: 10, horizontalScrollbarSize: 10 },
      }}
    />
  )
}
