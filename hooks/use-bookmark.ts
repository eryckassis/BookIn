"use client"

/**
 * useBookmark
 *
 * Per-document "save my place" store. Owns:
 *  - the saved page number (so the viewer can auto-jump on open)
 *  - an optional custom icon (photo or GIF, base64 data URL) used to
 *    personalize the bookmark button in the toolbar
 *
 * Both pieces of state are persisted to localStorage under a versioned
 * namespace, keyed by the PDFDocument id — matching the highlight store's
 * per-document pattern so all user-owned PDF metadata stays co-located.
 *
 * Storage quota note: images are expected to have been compressed upstream
 * by `resizeImageTo1080p` (static) or rejected above MAX_ANIMATED_FILE_BYTES
 * (GIF). That keeps a single bookmark payload well under the 5 MB
 * localStorage cap most browsers enforce.
 */

import { useCallback, useEffect, useState } from "react"

export interface BookmarkRecord {
  /** 1-based page number the user left off on. */
  page: number
  /**
   * Personalized icon shown inside the bookmark button and the ribbon
   * overlay. Data URL so it survives a reload without needing a blob ref.
   */
  iconUrl?: string
  /** ms-since-epoch stamp, used as a tie-breaker when sorting. */
  updatedAt: number
}

const STORAGE_PREFIX = "pdf-bookmark:v1:"

function storageKey(documentId: string) {
  return `${STORAGE_PREFIX}${documentId}`
}

export interface UseBookmarkReturn {
  bookmark: BookmarkRecord | null
  savedPage: number | null
  iconUrl: string | undefined
  /** Create or update the saved page. Keeps the existing icon if any. */
  saveBookmark: (page: number) => void
  /** Remove the bookmark entirely (page + icon). */
  clearBookmark: () => void
  /** Attach (or detach) a personalized icon. Preserves the saved page. */
  setIcon: (url: string | undefined) => void
  /** Flag set to `true` after the initial localStorage read has run. */
  hydrated: boolean
}

export function useBookmark(documentId: string): UseBookmarkReturn {
  const [bookmark, setBookmark] = useState<BookmarkRecord | null>(null)
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    setHydrated(false)
    if (typeof window === "undefined") return
    try {
      const raw = window.localStorage.getItem(storageKey(documentId))
      if (raw) {
        const parsed = JSON.parse(raw) as BookmarkRecord
        if (parsed && typeof parsed.page === "number" && parsed.page > 0) {
          setBookmark(parsed)
          setHydrated(true)
          return
        }
      }
      setBookmark(null)
    } catch {
      setBookmark(null)
    } finally {
      setHydrated(true)
    }
  }, [documentId])

  /**
   * Centralised writer. Always goes through here so the on-disk value
   * stays in lockstep with local state.
   */
  const persist = useCallback(
    (next: BookmarkRecord | null) => {
      if (typeof window === "undefined") return
      try {
        if (next) {
          window.localStorage.setItem(
            storageKey(documentId),
            JSON.stringify(next)
          )
        } else {
          window.localStorage.removeItem(storageKey(documentId))
        }
      } catch (err) {
        console.warn("[pdf] failed to persist bookmark", err)
      }
    },
    [documentId]
  )

  const saveBookmark = useCallback(
    (page: number) => {
      setBookmark((prev) => {
        const next: BookmarkRecord = {
          page,
          iconUrl: prev?.iconUrl,
          updatedAt: Date.now(),
        }
        persist(next)
        return next
      })
    },
    [persist]
  )

  const clearBookmark = useCallback(() => {
    persist(null)
    setBookmark(null)
  }, [persist])

  const setIcon = useCallback(
    (url: string | undefined) => {
      setBookmark((prev) => {
        const next: BookmarkRecord = {
          // Preserve whatever page is currently saved; fall back to 1 if
          // the user customises the icon before ever saving a page.
          page: prev?.page ?? 1,
          iconUrl: url,
          updatedAt: Date.now(),
        }
        persist(next)
        return next
      })
    },
    [persist]
  )

  return {
    bookmark,
    savedPage: bookmark?.page ?? null,
    iconUrl: bookmark?.iconUrl,
    saveBookmark,
    clearBookmark,
    setIcon,
    hydrated,
  }
}
