"use client"

/**
 * conectin-shared
 *
 * Tiny, dependency-free layer that every ConectIn sub-component uses:
 *
 *  - `ICON_REGISTRY`      — maps our `ConectInIconKey` string literals
 *                           onto real lucide components. Keeping the
 *                           mapping in one place means the type layer
 *                           (persisted JSON, graph rendering) stays
 *                           agnostic of the component tree.
 *  - `ICON_KEYS`          — ordered array reused by the icon picker.
 *  - `resolveIcon(key)`   — safe lookup with a fallback so a legacy
 *                           payload can never crash the explorer.
 *  - `extractOutlinks`    — parses `[[Wiki Link]]` syntax from the
 *                           markdown body. Deduped + case-preserving.
 *  - `stripMarkdown`      — trims a markdown blob down to a plain
 *                           text preview for explorer tooltips.
 */

import {
  Archive,
  BookOpen,
  Bookmark,
  Brain,
  Cloud,
  Code,
  Compass,
  Database,
  FileText,
  Folder,
  Hash,
  Lightbulb,
  Link as LinkIcon,
  PenTool,
  Star,
  Tag,
  Target,
  Zap,
  type LucideIcon,
} from "lucide-react"
import type {
  ConectInFolder,
  ConectInGraphGroup,
  ConectInIconKey,
  ConectInNote,
} from "@/types/pdf"

export const ICON_REGISTRY: Record<ConectInIconKey, LucideIcon> = {
  "file-text": FileText,
  folder: Folder,
  brain: Brain,
  "book-open": BookOpen,
  lightbulb: Lightbulb,
  target: Target,
  code: Code,
  database: Database,
  cloud: Cloud,
  tag: Tag,
  bookmark: Bookmark,
  zap: Zap,
  star: Star,
  archive: Archive,
  link: LinkIcon,
  "pen-tool": PenTool,
  hash: Hash,
  compass: Compass,
}

export const ICON_KEYS: ConectInIconKey[] = [
  "file-text",
  "folder",
  "brain",
  "book-open",
  "lightbulb",
  "target",
  "code",
  "database",
  "cloud",
  "tag",
  "bookmark",
  "zap",
  "star",
  "archive",
  "link",
  "pen-tool",
  "hash",
  "compass",
]

export function resolveIcon(key: string | undefined): LucideIcon {
  if (!key) return FileText
  return ICON_REGISTRY[key as ConectInIconKey] ?? FileText
}

/**
 * Extract every `[[Wiki Link]]` target from a markdown body. We use a
 * Set internally so the same note referenced multiple times only
 * produces a single outgoing edge in the graph.
 */
export function extractOutlinks(content: string): string[] {
  if (!content) return []
  const regex = /\[\[([^\[\]]+?)\]\]/g
  const hits = new Set<string>()
  let match: RegExpExecArray | null
  // Cap the walk at 2000 matches to keep a pathological note from
  // locking the render loop.
  let safety = 0
  while ((match = regex.exec(content)) !== null && safety < 2000) {
    const target = match[1].trim()
    if (target) hits.add(target)
    safety++
  }
  return Array.from(hits)
}

/**
 * Drop the most common markdown decorations so a note body can be
 * previewed as a clean one-liner in the explorer tooltip / graph
 * hover card.
 */
export function stripMarkdown(content: string, maxLen = 120): string {
  if (!content) return ""
  const plain = content
    .replace(/```[\s\S]*?```/g, " ") // fenced code
    .replace(/`[^`]*`/g, " ") // inline code
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ") // images
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1") // links
    .replace(/\[\[([^\]]+)\]\]/g, "$1") // wiki-links
    .replace(/^#+\s+/gm, "") // headings
    .replace(/[>*_~]+/g, " ") // markup chars
    .replace(/\s+/g, " ")
    .trim()
  return plain.length > maxLen ? `${plain.slice(0, maxLen - 1)}…` : plain
}

/* -------------------------------------------------------------------------- */
/*               Phase-26 — Graph group query parsing + matching              */
/* -------------------------------------------------------------------------- */

/**
 * Extract the `path:"..."` or `path:xxx` payload from a free-text group
 * query. Returns `null` when the query contains no `path:` token so the
 * caller can decide whether to treat the group as "matches nothing" or
 * as a free-form label.
 *
 * Supported syntaxes (case-insensitive `path`):
 *
 *   path:"Conceitos da Programação"   → "Conceitos da Programação"
 *   path: "Curso NVIDIA"              → "Curso NVIDIA"
 *   path:Anotações                    → "Anotações"
 *   Sites para meu uso path:Links     → "Links"
 */
export function parsePathQuery(query: string): string | null {
  if (!query) return null
  const quoted = /path\s*:\s*"([^"]+)"/i.exec(query)
  if (quoted) return quoted[1].trim()
  const bare = /path\s*:\s*([^\s"]+)/i.exec(query)
  if (bare) return bare[1].trim()
  return null
}

/**
 * Build the full human-readable path of a folder, joined with "/".
 * Walks the parent chain and memoises via the passed Map so a graph
 * with N notes doesn't pay an O(depth·N) cost on every render.
 */
function folderPath(
  folderId: string | null,
  folderById: Map<string, ConectInFolder>,
  cache: Map<string, string>,
): string {
  if (!folderId) return ""
  const cached = cache.get(folderId)
  if (cached !== undefined) return cached
  const folder = folderById.get(folderId)
  if (!folder) {
    cache.set(folderId, "")
    return ""
  }
  const parent = folder.parentId
    ? folderPath(folder.parentId, folderById, cache)
    : ""
  const full = parent ? `${parent}/${folder.name}` : folder.name
  cache.set(folderId, full)
  return full
}

/**
 * Resolve the first group that matches a given note, or `null` if
 * nothing matches. Used to tint graph nodes in `<KnowledgeGraph/>`.
 *
 * A group matches when its `path:` target appears (case-insensitive)
 * anywhere in the note's folder chain *or* in the note's own name —
 * this mirrors how Obsidian treats the root-level note as if its
 * "path" were literally its name.
 */
export function matchNoteToGroups(
  note: ConectInNote,
  folderById: Map<string, ConectInFolder>,
  groups: ConectInGraphGroup[],
  pathCache: Map<string, string>,
): ConectInGraphGroup | null {
  if (groups.length === 0) return null
  const fullPath = folderPath(note.folderId, folderById, pathCache)
  // Include the note name so root-level notes can be grouped by name.
  const haystack = `${fullPath}/${note.name}`.toLowerCase()
  for (const group of groups) {
    const target = parsePathQuery(group.query)
    if (!target) continue
    if (haystack.includes(target.toLowerCase())) return group
  }
  return null
}
