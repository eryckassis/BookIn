"use client"

/**
 * ConectInExplorer
 *
 * Obsidian-inspired file-tree panel. Renders every folder + note as a
 * nested list, and gives each row a three-dot button that opens the
 * `CustomizePopover` (icon + colour + rename + delete). Root-level
 * items live under the "Vault" header; nested folders expand on
 * click via a chevron, mirroring the reference screenshot.
 *
 * Keyboard / a11y:
 *  - Each node is a `<button>` so it's tab-reachable without a
 *    custom roving-tabindex pattern.
 *  - `aria-expanded` is set on folder toggles so screen readers
 *    announce the tree state.
 *  - The active note row carries `aria-current="true"` so assistive
 *    tech can jump straight to the opened file.
 */

import { useMemo, useState } from "react"
import {
  ChevronRight,
  FolderPlus,
  FilePlus,
  MoreHorizontal,
  Trash2,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import type {
  ConectInFolder,
  ConectInIconKey,
  ConectInNote,
} from "@/types/pdf"
import { CustomizePopover } from "./customize-popover"
import { resolveIcon } from "./conectin-shared"
import { cn } from "@/lib/utils"

interface ConectInExplorerProps {
  folders: ConectInFolder[]
  notes: ConectInNote[]
  activeNoteId: string | null
  onSelectNote: (id: string) => void
  onCreateFolder: (parentId: string | null) => void
  onCreateNote: (folderId: string | null) => void
  onUpdateFolder: (
    id: string,
    updates: Partial<
      Pick<ConectInFolder, "name" | "iconKey" | "color" | "parentId">
    >
  ) => void
  onUpdateNote: (
    id: string,
    updates: Partial<Pick<ConectInNote, "name" | "iconKey" | "color">>
  ) => void
  onDeleteFolder: (id: string) => void
  onDeleteNote: (id: string) => void
}

export function ConectInExplorer({
  folders,
  notes,
  activeNoteId,
  onSelectNote,
  onCreateFolder,
  onCreateNote,
  onUpdateFolder,
  onUpdateNote,
  onDeleteFolder,
  onDeleteNote,
}: ConectInExplorerProps) {
  // Expand/collapse state per folder. Kept local to the component —
  // it's ephemeral UI and doesn't need to survive a reload.
  const [expanded, setExpanded] = useState<Set<string>>(new Set())

  // Pre-bucket folders + notes by parent id so the recursion below is O(n).
  const { foldersByParent, notesByFolder } = useMemo(() => {
    const fmap = new Map<string | null, ConectInFolder[]>()
    const nmap = new Map<string | null, ConectInNote[]>()
    for (const f of folders) {
      const list = fmap.get(f.parentId) ?? []
      list.push(f)
      fmap.set(f.parentId, list)
    }
    for (const n of notes) {
      const list = nmap.get(n.folderId) ?? []
      list.push(n)
      nmap.set(n.folderId, list)
    }
    // Alphabetical ordering for both lists so the explorer reads
    // like a real filesystem.
    for (const list of fmap.values())
      list.sort((a, b) => a.name.localeCompare(b.name))
    for (const list of nmap.values())
      list.sort((a, b) => a.name.localeCompare(b.name))
    return { foldersByParent: fmap, notesByFolder: nmap }
  }, [folders, notes])

  const toggleFolder = (id: string) => {
    setExpanded((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const renderFolder = (folder: ConectInFolder, depth: number) => {
    const isOpen = expanded.has(folder.id)
    const Icon = resolveIcon(folder.iconKey)
    const childFolders = foldersByParent.get(folder.id) ?? []
    const childNotes = notesByFolder.get(folder.id) ?? []

    return (
      <li key={folder.id} className="group/folder">
        <div
          className={cn(
            "group/row flex items-center gap-1 rounded-md px-1 py-1",
            "hover:bg-white/5 transition-colors"
          )}
          style={{ paddingLeft: `${depth * 12 + 4}px` }}
        >
          <button
            type="button"
            onClick={() => toggleFolder(folder.id)}
            aria-expanded={isOpen}
            aria-label={isOpen ? "Collapse" : "Expand"}
            className="shrink-0 w-4 h-4 flex items-center justify-center text-white/40 hover:text-white/80"
          >
            <ChevronRight
              className={cn(
                "w-3 h-3 transition-transform duration-150",
                isOpen && "rotate-90"
              )}
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            onClick={() => toggleFolder(folder.id)}
            className="flex-1 min-w-0 flex items-center gap-1.5 text-left"
          >
            <Icon
              className="w-3.5 h-3.5 shrink-0"
              style={{ color: folder.color }}
              aria-hidden="true"
            />
            <span className="truncate text-[13px] text-white/85">
              {folder.name}
            </span>
          </button>

          <div
            className={cn(
              "shrink-0 flex items-center gap-0.5",
              "opacity-0 group-hover/row:opacity-100 transition-opacity"
            )}
          >
            <button
              type="button"
              onClick={() => {
                setExpanded((p) => new Set(p).add(folder.id))
                onCreateNote(folder.id)
              }}
              aria-label="Nova nota"
              title="Nova nota"
              className="p-1 rounded text-white/50 hover:text-white hover:bg-white/10"
            >
              <FilePlus className="w-3 h-3" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => {
                setExpanded((p) => new Set(p).add(folder.id))
                onCreateFolder(folder.id)
              }}
              aria-label="Nova pasta"
              title="Nova pasta"
              className="p-1 rounded text-white/50 hover:text-white hover:bg-white/10"
            >
              <FolderPlus className="w-3 h-3" aria-hidden="true" />
            </button>

            <FolderMenu
              folder={folder}
              onUpdateFolder={onUpdateFolder}
              onDeleteFolder={onDeleteFolder}
            />
          </div>
        </div>

        {isOpen ? (
          <ul className="flex flex-col">
            {childFolders.map((f) => renderFolder(f, depth + 1))}
            {childNotes.map((n) => renderNote(n, depth + 1))}
          </ul>
        ) : null}
      </li>
    )
  }

  const renderNote = (note: ConectInNote, depth: number) => {
    const Icon = resolveIcon(note.iconKey)
    const isActive = note.id === activeNoteId

    return (
      <li key={note.id}>
        <div
          className={cn(
            "group/row flex items-center gap-1 rounded-md py-1",
            isActive ? "bg-white/10" : "hover:bg-white/5",
            "transition-colors"
          )}
          style={{ paddingLeft: `${depth * 12 + 24}px`, paddingRight: "4px" }}
        >
          <button
            type="button"
            onClick={() => onSelectNote(note.id)}
            aria-current={isActive}
            className="flex-1 min-w-0 flex items-center gap-1.5 text-left"
          >
            <Icon
              className="w-3.5 h-3.5 shrink-0"
              style={{ color: note.color }}
              aria-hidden="true"
            />
            <span
              className={cn(
                "truncate text-[13px]",
                isActive ? "text-white" : "text-white/70"
              )}
            >
              {note.name}
            </span>
          </button>

          <NoteMenu
            note={note}
            onUpdateNote={onUpdateNote}
            onDeleteNote={onDeleteNote}
          />
        </div>
      </li>
    )
  }

  const rootFolders = foldersByParent.get(null) ?? []
  const rootNotes = notesByFolder.get(null) ?? []
  const isEmpty = rootFolders.length === 0 && rootNotes.length === 0

  return (
    <aside
      aria-label="ConectIn file explorer"
      className={cn(
        "flex flex-col w-72 shrink-0 border-r border-white/10",
        "bg-[#161616] text-white"
      )}
    >
      <header className="flex items-center justify-between px-3 py-3 border-b border-white/10">
        <div className="min-w-0">
          <p className="text-[10px] uppercase tracking-[0.18em] text-white/40">
            Vault
          </p>
          <h2 className="text-sm font-semibold truncate">ConectIn</h2>
        </div>
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => onCreateNote(null)}
            aria-label="Nova nota"
            title="Nova nota"
            className="h-7 w-7 text-white/70 hover:text-white hover:bg-white/10"
          >
            <FilePlus className="w-4 h-4" aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => onCreateFolder(null)}
            aria-label="Nova pasta"
            title="Nova pasta"
            className="h-7 w-7 text-white/70 hover:text-white hover:bg-white/10"
          >
            <FolderPlus className="w-4 h-4" aria-hidden="true" />
          </Button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto scrollbar-hide p-2">
        {isEmpty ? (
          <div className="flex flex-col items-center justify-center gap-3 h-full text-center px-4">
            <p className="text-xs text-white/50 text-balance">
              Seu vault está vazio. Crie uma nota para começar a conectar
              ideias com <code className="text-[#FF77B5]">[[wiki-links]]</code>.
            </p>
            <Button
              type="button"
              size="sm"
              onClick={() => onCreateNote(null)}
              className="bg-[#FF77B5] text-black hover:bg-[#FF77B5]/90"
            >
              <FilePlus className="w-3.5 h-3.5 mr-1.5" />
              Nova nota
            </Button>
          </div>
        ) : (
          <ul className="flex flex-col">
            {rootFolders.map((f) => renderFolder(f, 0))}
            {rootNotes.map((n) => renderNote(n, 0))}
          </ul>
        )}
      </div>
    </aside>
  )
}

/* -------------------------------------------------------------------------- */
/*                          Inline per-row menus                              */
/* -------------------------------------------------------------------------- */

function FolderMenu({
  folder,
  onUpdateFolder,
  onDeleteFolder,
}: {
  folder: ConectInFolder
  onUpdateFolder: ConectInExplorerProps["onUpdateFolder"]
  onDeleteFolder: ConectInExplorerProps["onDeleteFolder"]
}) {
  return (
    <CustomizePopover
      currentIcon={folder.iconKey}
      currentColor={folder.color}
      onChangeIcon={(key: ConectInIconKey) =>
        onUpdateFolder(folder.id, { iconKey: key })
      }
      onChangeColor={(hex) => onUpdateFolder(folder.id, { color: hex })}
      headerSlot={
        <>
          <label
            htmlFor={`folder-name-${folder.id}`}
            className="text-[10px] uppercase tracking-[0.14em] text-white/40"
          >
            Nome
          </label>
          <Input
            id={`folder-name-${folder.id}`}
            defaultValue={folder.name}
            onBlur={(e) =>
              onUpdateFolder(folder.id, { name: e.target.value.trim() })
            }
            className="h-8 bg-black/40 border-white/10 text-white"
          />
        </>
      }
      footerSlot={
        <button
          type="button"
          onClick={() => onDeleteFolder(folder.id)}
          className={cn(
            "w-full flex items-center gap-2 px-2 py-1.5 rounded-md",
            "text-xs text-red-400 hover:text-red-300 hover:bg-red-500/10",
            "transition-colors"
          )}
        >
          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
          Excluir pasta
        </button>
      }
    >
      <button
        type="button"
        aria-label="Opções da pasta"
        className="p-1 rounded text-white/50 hover:text-white hover:bg-white/10"
      >
        <MoreHorizontal className="w-3 h-3" aria-hidden="true" />
      </button>
    </CustomizePopover>
  )
}

function NoteMenu({
  note,
  onUpdateNote,
  onDeleteNote,
}: {
  note: ConectInNote
  onUpdateNote: ConectInExplorerProps["onUpdateNote"]
  onDeleteNote: ConectInExplorerProps["onDeleteNote"]
}) {
  return (
    <CustomizePopover
      currentIcon={note.iconKey}
      currentColor={note.color}
      onChangeIcon={(key: ConectInIconKey) =>
        onUpdateNote(note.id, { iconKey: key })
      }
      onChangeColor={(hex) => onUpdateNote(note.id, { color: hex })}
      headerSlot={
        <>
          <label
            htmlFor={`note-name-${note.id}`}
            className="text-[10px] uppercase tracking-[0.14em] text-white/40"
          >
            Nome
          </label>
          <Input
            id={`note-name-${note.id}`}
            defaultValue={note.name}
            onBlur={(e) =>
              onUpdateNote(note.id, { name: e.target.value.trim() })
            }
            className="h-8 bg-black/40 border-white/10 text-white"
          />
        </>
      }
      footerSlot={
        <button
          type="button"
          onClick={() => onDeleteNote(note.id)}
          className={cn(
            "w-full flex items-center gap-2 px-2 py-1.5 rounded-md",
            "text-xs text-red-400 hover:text-red-300 hover:bg-red-500/10",
            "transition-colors"
          )}
        >
          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
          Excluir nota
        </button>
      }
    >
      <button
        type="button"
        aria-label="Opções da nota"
        className={cn(
          "p-1 rounded text-white/40 hover:text-white hover:bg-white/10",
          "opacity-0 group-hover/row:opacity-100 aria-current-visible:opacity-100 transition-opacity"
        )}
      >
        <MoreHorizontal className="w-3 h-3" aria-hidden="true" />
      </button>
    </CustomizePopover>
  )
}
