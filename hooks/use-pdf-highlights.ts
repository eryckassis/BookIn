"use client"

/**
 * usePDFHighlights
 *
 * Per-document highlight store for the PDF viewer. Responsibilities
 * (SOLID / SRP):
 *  - hold the list of highlights for the currently opened document
 *  - expose the active tool (`highlight` / `eraser` / null) + active color
 *  - persist every mutation to localStorage under a versioned namespace,
 *    keyed by the PDFDocument id — so the user's annotations survive a
 *    page reload and are scoped to each book
 *
 * Rects are stored as *fractions of the unscaled page* (0..1). This keeps
 * them zoom-independent: the overlay layer rescales them at render time
 * using the actual rendered page size.
 */

import { useCallback, useEffect, useState } from "react"

/**
 * A rectangle normalized against the page dimensions (0..1 on each axis).
 * Storing in fractional space means the same highlight renders correctly
 * at any zoom level without re-persisting.
 */
export interface NormalizedRect {
  x: number
  y: number
  width: number
  height: number
}

export interface PDFHighlight {
  id: string
  pageNumber: number
  color: string
  rects: NormalizedRect[]
  createdAt: number
}

/**
 * Preset palette for the highlighter toolbar. Picked for visibility on
 * light text and reasonable contrast after the dark-mode invert filter
 * (which mostly preserves hue thanks to the hue-rotate(180deg) pair).
 */
export const HIGHLIGHT_COLORS: Array<{
  id: string
  label: string
  value: string
}> = [
  { id: "yellow", label: "Yellow", value: "#facc15" },
  { id: "green", label: "Green", value: "#4ade80" },
  { id: "pink", label: "Pink", value: "#f472b6" },
  { id: "blue", label: "Blue", value: "#60a5fa" },
  { id: "orange", label: "Orange", value: "#fb923c" },
]

export type HighlightTool = "highlight" | "eraser" | null

const STORAGE_PREFIX = "pdf-highlights:v1:"

function storageKey(documentId: string) {
  return `${STORAGE_PREFIX}${documentId}`
}

export interface UsePDFHighlightsReturn {
  highlights: PDFHighlight[]
  tool: HighlightTool
  color: string
  setTool: (tool: HighlightTool) => void
  setColor: (color: string) => void
  addHighlight: (pageNumber: number, rects: NormalizedRect[]) => void
  removeHighlight: (id: string) => void
  clearHighlights: () => void
  getHighlightsForPage: (pageNumber: number) => PDFHighlight[]
}

/**
 * usePDFHighlights(documentId)
 *
 * Loads the stored highlights for `documentId` on mount (and whenever the
 * id changes), and writes back the full list on every mutation.
 */
export function usePDFHighlights(documentId: string): UsePDFHighlightsReturn {
  const [highlights, setHighlights] = useState<PDFHighlight[]>([])
  const [tool, setTool] = useState<HighlightTool>(null)
  const [color, setColor] = useState<string>(HIGHLIGHT_COLORS[0].value)
  // Avoid overwriting the persisted value with the empty initial state on
  // the very first effect run. We only start persisting after we've
  // hydrated the store from localStorage once.
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    setHydrated(false)
    setTool(null)
    if (typeof window === "undefined") return
    try {
      const raw = window.localStorage.getItem(storageKey(documentId))
      if (raw) {
        const parsed = JSON.parse(raw) as PDFHighlight[]
        if (Array.isArray(parsed)) {
          setHighlights(parsed)
          setHydrated(true)
          return
        }
      }
      setHighlights([])
    } catch {
      setHighlights([])
    } finally {
      setHydrated(true)
    }
  }, [documentId])

  useEffect(() => {
    if (!hydrated) return
    if (typeof window === "undefined") return
    try {
      window.localStorage.setItem(
        storageKey(documentId),
        JSON.stringify(highlights)
      )
    } catch (err) {
      // Quota errors shouldn't break the viewer — log and move on.
      console.warn("[pdf] failed to persist highlights", err)
    }
  }, [highlights, documentId, hydrated])

  const addHighlight = useCallback(
    (pageNumber: number, rects: NormalizedRect[]) => {
      if (rects.length === 0) return
      setHighlights((prev) => [
        ...prev,
        {
          id:
            typeof crypto !== "undefined" && "randomUUID" in crypto
              ? crypto.randomUUID()
              : `h-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          pageNumber,
          // Capture the current color at creation time so later palette
          // changes don't retroactively re-color older marks.
          color,
          rects,
          createdAt: Date.now(),
        },
      ])
    },
    [color]
  )

  const removeHighlight = useCallback((id: string) => {
    setHighlights((prev) => prev.filter((h) => h.id !== id))
  }, [])

  const clearHighlights = useCallback(() => {
    setHighlights([])
  }, [])

  const getHighlightsForPage = useCallback(
    (pageNumber: number) =>
      highlights.filter((h) => h.pageNumber === pageNumber),
    [highlights]
  )

  return {
    highlights,
    tool,
    color,
    setTool,
    setColor,
    addHighlight,
    removeHighlight,
    clearHighlights,
    getHighlightsForPage,
  }
}
