"use client"

/**
 * MarkdownEditor
 *
 * Obsidian-lite editor for ConectIn notes. Keeping the implementation
 * intentionally lightweight (no 3rd-party editor) — we pair a native
 * `<textarea>` for raw authoring with a deterministic, dependency-free
 * markdown renderer for the preview pane. Both sides share the same
 * wiki-link → note resolution so `[[Nota]]` reads identically while
 * editing and while reading.
 *
 * Responsibilities:
 *
 *  1. Debounced two-way bind — local `draft` state updates at
 *     keystroke speed, then pushes a patch to the store after 250 ms
 *     of quiet so every keystroke doesn't churn `localStorage`.
 *  2. Mode switcher — "editar" (split view) / "ler" (preview-only).
 *  3. Metadata strip — title + icon/color popover so the user can
 *     rename the note without going back to the explorer.
 */

import { useEffect, useMemo, useRef, useState } from "react"
import { Eye, Pencil } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import type {
  ConectInIconKey,
  ConectInNote,
} from "@/types/pdf"
import { CustomizePopover } from "./customize-popover"
import { resolveIcon } from "./conectin-shared"
import { renderMarkdownToReact } from "./markdown-renderer"
import { cn } from "@/lib/utils"

interface MarkdownEditorProps {
  note: ConectInNote
  /** Ordered list of every note name so the renderer can resolve `[[...]]`. */
  noteNames: string[]
  onUpdateNote: (
    id: string,
    updates: Partial<
      Pick<ConectInNote, "name" | "content" | "iconKey" | "color">
    >
  ) => void
  /** Resolver used when a wiki-link is clicked in the preview. */
  onOpenByName: (name: string) => void
}

type EditorMode = "split" | "preview"

export function MarkdownEditor({
  note,
  noteNames,
  onUpdateNote,
  onOpenByName,
}: MarkdownEditorProps) {
  const [mode, setMode] = useState<EditorMode>("split")

  // Local drafts (title + body) so typing never waits on the store to
  // re-render the whole explorer.
  const [draftTitle, setDraftTitle] = useState(note.name)
  const [draftContent, setDraftContent] = useState(note.content)

  // Reset drafts whenever the user switches to a different note.
  useEffect(() => {
    setDraftTitle(note.name)
    setDraftContent(note.content)
  }, [note.id, note.name, note.content])

  // Debounced push of content changes.
  const contentTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => {
    if (draftContent === note.content) return
    if (contentTimer.current) clearTimeout(contentTimer.current)
    contentTimer.current = setTimeout(() => {
      onUpdateNote(note.id, { content: draftContent })
    }, 250)
    return () => {
      if (contentTimer.current) clearTimeout(contentTimer.current)
    }
  }, [draftContent, note.id, note.content, onUpdateNote])

  const Icon = resolveIcon(note.iconKey)

  // Pre-compute the set of known note names so the renderer can
  // distinguish resolved vs. dangling wiki-links without an O(N*M)
  // pass per render.
  const knownNames = useMemo(() => {
    const set = new Set<string>()
    for (const n of noteNames) set.add(n.toLowerCase().trim())
    return set
  }, [noteNames])

  return (
    <section
      aria-label={`Editor — ${note.name}`}
      className="flex flex-col flex-1 min-w-0 bg-[#121212] text-white"
    >
      {/* Title strip -------------------------------------------------- */}
      <header className="flex items-center gap-3 px-6 py-4 border-b border-white/10">
        <CustomizePopover
          currentIcon={note.iconKey}
          currentColor={note.color}
          onChangeIcon={(k: ConectInIconKey) =>
            onUpdateNote(note.id, { iconKey: k })
          }
          onChangeColor={(hex) => onUpdateNote(note.id, { color: hex })}
        >
          <button
            type="button"
            aria-label="Personalizar nota"
            className="shrink-0 w-9 h-9 flex items-center justify-center rounded-md hover:bg-white/5 transition-colors"
            style={{ color: note.color }}
          >
            <Icon className="w-5 h-5" aria-hidden="true" />
          </button>
        </CustomizePopover>

        <Input
          value={draftTitle}
          onChange={(e) => setDraftTitle(e.target.value)}
          onBlur={(e) => {
            const value = e.target.value.trim()
            if (value && value !== note.name) {
              onUpdateNote(note.id, { name: value })
            } else {
              setDraftTitle(note.name)
            }
          }}
          aria-label="Título da nota"
          className={cn(
            "flex-1 min-w-0 h-10 bg-transparent border-0 px-0",
            "text-xl font-semibold text-white",
            "focus-visible:ring-0 focus-visible:ring-offset-0"
          )}
        />

        <div className="shrink-0 flex items-center gap-1 bg-white/5 rounded-lg p-0.5">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setMode("split")}
            aria-pressed={mode === "split"}
            className={cn(
              "h-8 gap-1.5 text-xs",
              mode === "split"
                ? "bg-white/15 text-white hover:bg-white/15"
                : "text-white/60 hover:text-white hover:bg-white/10"
            )}
          >
            <Pencil className="w-3.5 h-3.5" />
            Editar
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setMode("preview")}
            aria-pressed={mode === "preview"}
            className={cn(
              "h-8 gap-1.5 text-xs",
              mode === "preview"
                ? "bg-white/15 text-white hover:bg-white/15"
                : "text-white/60 hover:text-white hover:bg-white/10"
            )}
          >
            <Eye className="w-3.5 h-3.5" />
            Ler
          </Button>
        </div>
      </header>

      {/* Workspace body -------------------------------------------------- */}
      <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-2 overflow-hidden">
        {/* Raw markdown pane */}
        {mode === "split" ? (
          <textarea
            value={draftContent}
            onChange={(e) => setDraftContent(e.target.value)}
            spellCheck={false}
            aria-label="Editor Markdown"
            placeholder={
              "# Título da sua nota\n\nEscreva em Markdown. Use [[Nome da Nota]] para conectar ideias.\n\n- item 1\n- item 2\n"
            }
            className={cn(
              "h-full w-full resize-none p-6",
              "bg-[#121212] text-white/90 font-mono text-[13.5px] leading-6",
              "border-0 border-r border-white/10",
              "focus:outline-none focus:ring-0",
              "placeholder:text-white/30",
              "md:border-r"
            )}
          />
        ) : null}

        {/* Rendered preview pane */}
        <div
          className={cn(
            "h-full overflow-y-auto p-8 prose-sm max-w-none",
            "scrollbar-hide",
            mode === "preview" && "md:col-span-2"
          )}
        >
          {draftContent.trim().length === 0 ? (
            <p className="text-white/40 text-sm italic">
              A pré-visualização aparecerá aqui.
            </p>
          ) : (
            renderMarkdownToReact(draftContent, {
              knownNames,
              onOpenByName,
            })
          )}
        </div>
      </div>
    </section>
  )
}
