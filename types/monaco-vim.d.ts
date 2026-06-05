declare module "monaco-vim" {
  /** Initialise Vim keybindings on a Monaco editor; returns a disposable. */
  export function initVimMode(
    editor: unknown,
    statusbar?: HTMLElement | null,
  ): { dispose(): void }
}
