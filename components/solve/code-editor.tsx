"use client"

import { useEffect, useRef } from "react"
import Editor, { type BeforeMount, type OnMount } from "@monaco-editor/react"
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
  vimMode?: boolean
  readOnly?: boolean
}

/**
 * The live Monaco editor (JS only), registered with the shared emerald theme so
 * it matches the static Shiki code blocks. Vim keybindings toggle live via
 * monaco-vim. Loading state is a bare themed surface — no spinner/skeleton.
 */
export function CodeEditor({
  value,
  onChange,
  fontSize,
  tabWidth,
  minimap,
  wordWrap,
  vimMode = false,
  readOnly = false,
}: CodeEditorProps) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const editorRef = useRef<any>(null)
  const statusRef = useRef<HTMLDivElement>(null)
  const vimRef = useRef<{ dispose(): void } | null>(null)

  const beforeMount: BeforeMount = (monaco) => {
    defineRecallMonacoTheme(monaco)
  }

  const onMount: OnMount = (editor) => {
    editorRef.current = editor
    applyVim(vimMode)
  }

  function applyVim(enabled: boolean) {
    if (!editorRef.current) return
    vimRef.current?.dispose()
    vimRef.current = null
    if (enabled) {
      // Loaded lazily so it never runs during SSR.
      import("monaco-vim").then(({ initVimMode }) => {
        if (editorRef.current) {
          vimRef.current = initVimMode(editorRef.current, statusRef.current)
        }
      })
    }
  }

  // Toggle vim live when the setting changes.
  useEffect(() => {
    applyVim(vimMode)
    return () => {
      vimRef.current?.dispose()
      vimRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vimMode])

  return (
    <div className="flex h-full flex-col">
      <Editor
        language="javascript"
        theme={RECALL_MONACO_THEME_NAME}
        value={value}
        onChange={(next) => onChange(next ?? "")}
        beforeMount={beforeMount}
        onMount={onMount}
        loading={<div className="size-full bg-[#0c0f0e]" />}
        options={{
          readOnly,
          fontSize,
          tabSize: tabWidth,
          minimap: { enabled: minimap },
          wordWrap: wordWrap ? "on" : "off",
          fontFamily: "var(--font-geist-mono), ui-monospace, SFMono-Regular, Menlo, monospace",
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
      <div
        ref={statusRef}
        className={vimMode ? "border-t border-border px-3 py-1 font-mono text-[11px] text-muted-foreground" : "hidden"}
      />
    </div>
  )
}
