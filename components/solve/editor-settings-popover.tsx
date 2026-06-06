"use client"

import { SlidersHorizontal } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import {
  Popover,
  PopoverContent,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useSettingsStore } from "@/lib/stores/settings-store"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

/**
 * Editor preferences, surfaced in the Solve workbench toolbar where they take
 * effect (font size, tab width, vim, minimap, word wrap) plus the default layout
 * preset for new exercises. These used to live on the settings page; they're
 * relocated here so the page stays focused on the interview plan. Every change
 * writes through the settings store and persists to the DB.
 */
export function EditorSettingsPopover() {
  const editor = useSettingsStore((state) => state.editor)
  const updateEditor = useSettingsStore((state) => state.updateEditor)
  const defaultPreset = useSettingsStore((state) => state.solveLayoutPreset)
  const update = useSettingsStore((state) => state.update)

  return (
    <Popover>
      <Tooltip>
        <TooltipTrigger asChild>
          <PopoverTrigger asChild>
            <Button size="icon" variant="ghost">
              <SlidersHorizontal className="size-4" aria-hidden />
            </Button>
          </PopoverTrigger>
        </TooltipTrigger>
        <TooltipContent>Editor settings</TooltipContent>
      </Tooltip>
      <PopoverContent align="end" className="w-72 gap-3 p-3">
        <PopoverHeader>
          <PopoverTitle>Editor</PopoverTitle>
        </PopoverHeader>

        <div className="flex items-center justify-between gap-3">
          <Label className="text-sm">Font size</Label>
          <div className="flex w-40 items-center gap-2">
            <Slider
              min={11}
              max={20}
              step={1}
              value={[editor.fontSize]}
              onValueChange={([v]) => updateEditor({ fontSize: v })}
              className="flex-1"
            />
            <span className="w-8 text-right font-mono text-xs">{editor.fontSize}px</span>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3">
          <Label className="text-sm">Tab width</Label>
          <Select
            value={String(editor.tabWidth)}
            onValueChange={(v) => updateEditor({ tabWidth: Number(v) })}
          >
            <SelectTrigger size="sm" className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {[2, 4, 8].map((w) => (
                <SelectItem key={w} value={String(w)}>
                  {w} spaces
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center justify-between gap-3">
          <Label className="text-sm">Default layout</Label>
          <Select value={defaultPreset} onValueChange={(v) => update({ solveLayoutPreset: v as typeof defaultPreset })}>
            <SelectTrigger size="sm" className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="split-vertical">Split vertical</SelectItem>
              <SelectItem value="split-horizontal">Split horizontal</SelectItem>
              <SelectItem value="editor-only">Answer only</SelectItem>
              <SelectItem value="problem-only">Prompt only</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center justify-between gap-3">
          <Label className="text-sm">Vim mode</Label>
          <Switch checked={editor.vimMode} onCheckedChange={(c) => updateEditor({ vimMode: c })} />
        </div>

        <div className="flex items-center justify-between gap-3">
          <Label className="text-sm">Minimap</Label>
          <Switch checked={editor.minimap} onCheckedChange={(c) => updateEditor({ minimap: c })} />
        </div>

        <div className="flex items-center justify-between gap-3">
          <Label className="text-sm">Word wrap</Label>
          <Switch checked={editor.wordWrap} onCheckedChange={(c) => updateEditor({ wordWrap: c })} />
        </div>
      </PopoverContent>
    </Popover>
  )
}
