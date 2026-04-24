"use client"

/**
 * ConectInView
 *
 * Top-level ConectIn route. Responsible for:
 *
 *  1. Splitting the workspace into a left explorer + a right working
 *     surface (editor or graph), matching the reference brief.
 *  2. Wiring the view-mode toggle (Editor ↔ Grafo).
 *  3. Providing the "back to biblioteca" affordance so the user
 *     never feels stuck inside a nested SPA route (same treatment
 *     as Insights / Planner).
 *  4. Phase-26 — owning the graph UX state (physics sliders, group
 *     visibility, timelapse) and piping it into `<KnowledgeGraph/>`
 *     and `<GraphControls/>`. We keep this state here (instead of in
 *     the root store) because it is pure view state: hiding a group
 *     or pulling a slider should never survive a route change.
 *
 * The container is intentionally a single page with its own dark
 * background (#121212) so the experience feels like stepping into a
 * dedicated Second-Brain tool rather than a drop-in modal.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { ArrowLeft, Network, FileEdit } from "lucide-react"
import { Button } from "@/components/ui/button"
import type {
  ConectInFolder,
  ConectInIconKey,
  ConectInNote,
} from "@/types/pdf"
import { ConectInExplorer } from "./conectin-explorer"
import { MarkdownEditor } from "./markdown-editor"
import { KnowledgeGraph, DEFAULT_PHYSICS } from "./knowledge-graph"
import type { GraphPhysics } from "./knowledge-graph"
import { GraphControls } from "./graph-controls"
import { cn } from "@/lib/utils"

interface ConectInViewProps {
  folders: ConectInFolder[]
  notes: ConectInNote[]
  activeNoteId: string | null
  activeNote: ConectInNote | null
  viewMode: "editor" | "graph"
  onSetViewMode: (mode: "editor" | "graph") => void
  onSelectNote: (id: string | null) => void
  onCreateFolder: (input?: {
    name?: string
    parentId?: string | null
    iconKey?: ConectInIconKey
    color?: string
  }) => string
  onCreateNote: (input?: {
    name?: string
    folderId?: string | null
    content?: string
    iconKey?: ConectInIconKey
    color?: string
  }) => string
  onUpdateFolder: (
    id: string,
    updates: Partial<
      Pick<ConectInFolder, "name" | "iconKey" | "color" | "parentId">
    >
  ) => void
  onUpdateNote: (
    id: string,
    updates: Partial<
      Pick<ConectInNote, "name" | "folderId" | "content" | "iconKey" | "color">
    >
  ) => void
  onDeleteFolder: (id: string) => void
  onDeleteNote: (id: string) => void
  /** Resolve `[[Wiki Link]]` to a note for the renderer + graph edges. */
  resolveByName: (name: string) => ConectInNote | null
  onBack: () => void
}

// Timelapse tick — 200 ms / node as specified in the Phase-26 brief.
const TIMELAPSE_TICK_MS = 200

export function ConectInView({
  folders,
  notes,
  activeNoteId,
  activeNote,
  viewMode,
  onSetViewMode,
  onSelectNote,
  onCreateFolder,
  onCreateNote,
  onUpdateFolder,
  onUpdateNote,
  onDeleteFolder,
  onDeleteNote,
  resolveByName,
  onBack,
}: ConectInViewProps) {
  const noteNames = notes.map((n) => n.name)

  /* ------------------------------------------------------------------ */
  /*                Phase-26 — graph view state                          */
  /* ------------------------------------------------------------------ */
  const [physics, setPhysics] = useState<GraphPhysics>(DEFAULT_PHYSICS)
  const [hiddenFolderIds, setHiddenFolderIds] = useState<Set<string>>(
    () => new Set(),
  )
  const [timelapseRevealCount, setTimelapseRevealCount] = useState<number | null>(
    null,
  )
  const timelapseTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  /**
   * Group visibility toggle — memoised via ref-style updater so the
   * GraphControls panel never re-renders the parent tree on hover.
   */
  const handleToggleFolderHidden = useCallback((id: string) => {
    setHiddenFolderIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }, [])

  /**
   * Folder colour recolour. We forward straight into the store action so
   * the change is persisted to localStorage just like any other folder
   * mutation (rename, move, icon).
   */
  const handleUpdateFolderColor = useCallback(
    (id: string, color: string) => {
      onUpdateFolder(id, { color })
    },
    [onUpdateFolder],
  )

  /**
   * Chronological note order used by the Timelapse. We freeze the list
   * *at the moment the user presses play* (via the ref dance below)
   * so mid-timelapse vault edits don't re-shuffle the reveal sequence.
   */
  const sortedByCreatedAt = useMemo(
    () => notes.slice().sort((a, b) => a.createdAt - b.createdAt),
    [notes],
  )

  const clearTimelapseTimer = useCallback(() => {
    if (timelapseTimerRef.current) {
      clearInterval(timelapseTimerRef.current)
      timelapseTimerRef.current = null
    }
  }, [])

  const stopTimelapse = useCallback(() => {
    clearTimelapseTimer()
    setTimelapseRevealCount(null)
  }, [clearTimelapseTimer])

  const startTimelapse = useCallback(() => {
    if (sortedByCreatedAt.length === 0) return
    clearTimelapseTimer()
    setTimelapseRevealCount(0)
    timelapseTimerRef.current = setInterval(() => {
      setTimelapseRevealCount((prev) => {
        if (prev === null) return null
        const next = prev + 1
        if (next >= sortedByCreatedAt.length) {
          clearTimelapseTimer()
          // One more tick to guarantee the final frame shows every node,
          // then latch back to the "completed" state (= null = live view).
          window.setTimeout(() => setTimelapseRevealCount(null), 600)
          return sortedByCreatedAt.length
        }
        return next
      })
    }, TIMELAPSE_TICK_MS)
  }, [sortedByCreatedAt, clearTimelapseTimer])

  // Cancel timelapse when leaving the graph tab (stale animation = bad UX).
  useEffect(() => {
    if (viewMode !== "graph") stopTimelapse()
  }, [viewMode, stopTimelapse])

  // Cleanup on unmount.
  useEffect(() => clearTimelapseTimer, [clearTimelapseTimer])

  /**
   * Compose the final list of notes the graph should render.
   *
   *  1. Apply group visibility (hide notes whose folder is toggled off).
   *  2. Inject the folder colour as the node colour — matching the
   *     reference screenshots where every dot inherits its path's hue.
   *     Root-level notes keep their own colour.
   *  3. During timelapse, slice to the first N entries of the
   *     chronological order so new nodes appear to "pop in" one by one.
   */
  const displayNotes = useMemo<ConectInNote[]>(() => {
    const folderById = new Map(folders.map((f) => [f.id, f]))
    const visible = notes.filter(
      (n) => !(n.folderId && hiddenFolderIds.has(n.folderId)),
    )
    const coloured = visible.map((n) => {
      const folder = n.folderId ? folderById.get(n.folderId) : null
      if (!folder) return n
      return { ...n, color: folder.color }
    })
    if (timelapseRevealCount === null) return coloured
    // During timelapse we respect the visibility filter too — the user
    // shouldn't see hidden groups suddenly appear in the replay.
    const timelapseIds = new Set(
      sortedByCreatedAt.slice(0, timelapseRevealCount).map((n) => n.id),
    )
    return coloured.filter((n) => timelapseIds.has(n.id))
  }, [
    notes,
    folders,
    hiddenFolderIds,
    timelapseRevealCount,
    sortedByCreatedAt,
  ])

  /**
   * Wiki-link click handler shared by the editor preview *and* the
   * graph (indirectly). If the target note exists, we open it in
   * the editor; otherwise we create a new blank note with that name
   * so the user can materialise a dangling link with a single click
   * — same UX Obsidian ships with.
   */
  const handleOpenByName = useCallback(
    (name: string) => {
      const existing = resolveByName(name)
      if (existing) {
        onSelectNote(existing.id)
        onSetViewMode("editor")
        return
      }
      // Create on the fly (scoped to the current note's folder so the
      // new note lands near its author in the explorer).
      const folderId = activeNote?.folderId ?? null
      const id = onCreateNote({ name, folderId })
      onSelectNote(id)
      onSetViewMode("editor")
    },
    [activeNote, onCreateNote, onSelectNote, onSetViewMode, resolveByName],
  )

  // Double-click on a graph node → open the editor for that note.
  const handleGraphOpen = useCallback(
    (id: string) => {
      onSelectNote(id)
      onSetViewMode("editor")
    },
    [onSelectNote, onSetViewMode],
  )

  return (
    <div
      className={cn(
        "flex flex-col min-h-[calc(100vh-4rem)] w-full",
        "bg-[#121212] text-white",
      )}
    >
      {/* Header bar */}
      <header className="flex items-center justify-between gap-3 px-5 py-3 border-b border-white/10 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onBack}
            aria-label="Voltar"
            className="text-white/70 hover:text-white hover:bg-white/10"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          </Button>
          <div className="min-w-0">
            <h1 className="text-lg font-semibold text-balance truncate">
              ConectIn
            </h1>
            <p className="text-[11px] text-white/50 truncate">
              Seu vault de notas, gráficos e conexões.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 bg-white/5 rounded-lg p-0.5">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onSetViewMode("editor")}
            aria-pressed={viewMode === "editor"}
            className={cn(
              "h-8 gap-1.5 text-xs",
              viewMode === "editor"
                ? "bg-white/15 text-white hover:bg-white/15"
                : "text-white/60 hover:text-white hover:bg-white/10",
            )}
          >
            <FileEdit className="w-3.5 h-3.5" />
            Editor
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onSetViewMode("graph")}
            aria-pressed={viewMode === "graph"}
            className={cn(
              "h-8 gap-1.5 text-xs",
              viewMode === "graph"
                ? "bg-white/15 text-white hover:bg-white/15"
                : "text-white/60 hover:text-white hover:bg-white/10",
            )}
          >
            <Network className="w-3.5 h-3.5" />
            Grafo
          </Button>
        </div>
      </header>

      {/* Split workspace */}
      <div className="flex flex-1 min-h-0">
        <ConectInExplorer
          folders={folders}
          notes={notes}
          activeNoteId={activeNoteId}
          onSelectNote={(id) => {
            onSelectNote(id)
            onSetViewMode("editor")
          }}
          onCreateFolder={(parentId) => onCreateFolder({ parentId })}
          onCreateNote={(folderId) => onCreateNote({ folderId })}
          onUpdateFolder={onUpdateFolder}
          onUpdateNote={onUpdateNote}
          onDeleteFolder={onDeleteFolder}
          onDeleteNote={onDeleteNote}
        />

        <main className="flex-1 min-w-0 flex flex-col bg-[#121212] relative">
          {viewMode === "graph" ? (
            <>
              <KnowledgeGraph
                notes={displayNotes}
                activeNoteId={activeNoteId}
                resolveByName={resolveByName}
                onOpenNote={handleGraphOpen}
                physics={physics}
              />
              <GraphControls
                folders={folders}
                hiddenFolderIds={hiddenFolderIds}
                onToggleFolderHidden={handleToggleFolderHidden}
                onUpdateFolderColor={handleUpdateFolderColor}
                physics={physics}
                onUpdatePhysics={setPhysics}
                onStartTimelapse={startTimelapse}
                isTimelapseRunning={timelapseRevealCount !== null}
                onStopTimelapse={stopTimelapse}
              />
            </>
          ) : activeNote ? (
            <MarkdownEditor
              note={activeNote}
              noteNames={noteNames}
              onUpdateNote={onUpdateNote}
              onOpenByName={handleOpenByName}
            />
          ) : (
            <EmptyEditorState
              hasNotes={notes.length > 0}
              onCreateNote={() => {
                const id = onCreateNote({})
                onSelectNote(id)
              }}
              onOpenGraph={() => onSetViewMode("graph")}
            />
          )}
        </main>
      </div>
    </div>
  )
}

function EmptyEditorState({
  hasNotes,
  onCreateNote,
  onOpenGraph,
}: {
  hasNotes: boolean
  onCreateNote: () => void
  onOpenGraph: () => void
}) {
  return (
    <div className="flex-1 flex items-center justify-center p-8">
      <div className="max-w-md text-center space-y-4">
        <div className="mx-auto w-14 h-14 rounded-2xl bg-white/5 flex items-center justify-center">
          <Network className="w-6 h-6 text-[#FF77B5]" aria-hidden="true" />
        </div>
        <div className="space-y-1">
          <h2 className="text-xl font-semibold tracking-tight text-white text-balance">
            {hasNotes
              ? "Selecione uma nota para começar"
              : "Construa seu Segundo Cérebro"}
          </h2>
          <p className="text-sm text-white/60 text-balance leading-6">
            {hasNotes
              ? "Clique em uma nota no explorador à esquerda ou abra o grafo de conhecimento para ver como tudo se conecta."
              : "Crie sua primeira nota em Markdown. Use [[Nome da Nota]] para criar conexões bidirecionais e veja seu conhecimento se materializar no grafo."}
          </p>
        </div>
        <div className="flex items-center justify-center gap-2">
          <Button
            type="button"
            onClick={onCreateNote}
            className="bg-[#FF77B5] text-black hover:bg-[#FF77B5]/90"
          >
            Criar nova nota
          </Button>
          {hasNotes ? (
            <Button
              type="button"
              variant="ghost"
              onClick={onOpenGraph}
              className="text-white/70 hover:text-white hover:bg-white/10"
            >
              <Network className="w-4 h-4 mr-1.5" />
              Ver grafo
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  )
}
