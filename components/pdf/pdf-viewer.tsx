"use client"

import {
  useState,
  useCallback,
  useRef,
  useEffect,
  type KeyboardEvent,
  type FocusEvent,
} from "react"
import { Document, Page, pdfjs } from "react-pdf"
import { cn } from "@/lib/utils"
import type { PDFDocument } from "@/types/pdf"
import { usePDFHighlights } from "@/hooks/use-pdf-highlights"
import { useBookmark } from "@/hooks/use-bookmark"
import { useAudioPlayerContext } from "@/hooks/use-audio-player-context"
import { PDFToolbar } from "./pdf-toolbar"
import { HighlightLayer } from "./highlight-layer"
import { BookmarkImageModal } from "./bookmark-image-modal"

import "react-pdf/dist/Page/AnnotationLayer.css"
import "react-pdf/dist/Page/TextLayer.css"

// Set up PDF.js worker
pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`

/**
 * Phase-20 — PDF.js loader options.
 *
 * Without a `cMapUrl`, PDF.js falls back to the raw glyph codes when
 * the PDF uses Identity-H / custom encodings (very common in CJK or
 * subsetted Latin fonts). That's exactly what produced the
 * "PLFURJHUHQFLDQQR" gibberish on the text layer: the glyphs *look*
 * right because the embedded font paints them visually, but
 * `getSelection().toString()` returns the code points unmapped.
 *
 * Pointing CMaps + standard fonts at the unpkg CDN (version-pinned to
 * the running `pdfjs-dist` build) gives the worker everything it
 * needs to decode the text layer into real Unicode — fixing copy and
 * native text selection inside the PDF.
 *
 * Declared at module scope so the object identity is stable; react-pdf
 * re-loads the document whenever `options` changes by reference.
 */
const PDF_DOCUMENT_OPTIONS = {
  cMapUrl: `https://unpkg.com/pdfjs-dist@${pdfjs.version}/cmaps/`,
  cMapPacked: true,
  standardFontDataUrl: `https://unpkg.com/pdfjs-dist@${pdfjs.version}/standard_fonts/`,
} as const

interface PDFViewerProps {
  document: PDFDocument
  onClose: () => void
  isDarkMode: boolean
  /* Phase-21 — auto-capture of highlighted passages into the Cofre
     has been removed. The Mural is now 100% manual. The highlighter
     continues to paint colored marks on the PDF for re-reading, but
     no insight is produced. */
  /**
   * Phase-18 — heartbeat for the auto-ranked Top Books feature. Called
   * roughly every 5 s while the viewer is mounted + visible with the
   * elapsed interval in **milliseconds**. The store aggregates these
   * ticks to rank books by total reading time.
   */
  onReadingTick?: (ms: number) => void
}

/**
 * PDFViewer
 *
 * SPA overlay that renders a single PDF with zoom, pagination, a
 * highlighter (with color palette + eraser) and a personalisable
 * bookmark. The viewer is mostly a composition layer — each concern
 * lives in its own hook/component:
 *
 *   - usePDFHighlights ...... per-document highlight list + tool state
 *   - useBookmark ........... per-document saved page + custom icon
 *   - HighlightLayer ........ overlay painted on top of the react-pdf page
 *   - PDFToolbar ............ presentational toolbar (no state of its own)
 *   - BookmarkImageModal .... reuses the shared crop primitives
 */
export function PDFViewer({
  document,
  onClose,
  isDarkMode,
  onReadingTick,
}: PDFViewerProps) {
  /*
   * Phase-18 — the audio player lives globally (app root). We only
   * need a handle here to (a) dispatch "play this PDF as audiobook"
   * from the toolbar button, and (b) reflect the "currently playing"
   * state so the toolbar button can pulse.
   */
  const audio = useAudioPlayerContext()
  const [numPages, setNumPages] = useState<number>(0)
  const [pageNumber, setPageNumber] = useState<number>(1)
  const [scale, setScale] = useState<number>(1.0)
  const [isLoading, setIsLoading] = useState<boolean>(true)
  const [pageInput, setPageInput] = useState<string>("1")
  const [bookmarkImageOpen, setBookmarkImageOpen] = useState(false)

  const scrollContainerRef = useRef<HTMLElement | null>(null)
  // Wraps the <Page> DOM so the HighlightLayer can measure it and attach
  // selection listeners without reaching into react-pdf internals.
  const pageWrapperRef = useRef<HTMLDivElement | null>(null)

  const highlights = usePDFHighlights(document.id)
  const bookmark = useBookmark(document.id)

  /**
   * Auto-jump to the saved page on first open, once we know both:
   *   1. The document reported its page count (so we can clamp safely).
   *   2. The bookmark hook finished hydrating from localStorage.
   * Uses a ref so we only ever jump once per open, not on every hydration
   * cycle.
   */
  const didAutoJumpRef = useRef(false)
  useEffect(() => {
    if (didAutoJumpRef.current) return
    if (!bookmark.hydrated) return
    if (numPages === 0) return
    const saved = bookmark.savedPage
    if (saved && saved >= 1 && saved <= numPages) {
      setPageNumber(saved)
    }
    didAutoJumpRef.current = true
  }, [bookmark.hydrated, bookmark.savedPage, numPages])

  // Reset the auto-jump flag when the document changes, so opening a
  // different PDF in the same session still restores its bookmark.
  useEffect(() => {
    didAutoJumpRef.current = false
  }, [document.id])

  // Keep the page input in sync with the real page number (arrows / prev-next).
  useEffect(() => {
    setPageInput(String(pageNumber))
  }, [pageNumber])

  // When the page or zoom changes, scroll the viewport back to the
  // top-left so the new/resized page is visible from its start.
  useEffect(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({ top: 0, left: 0 })
    }
  }, [pageNumber, scale])

  const onDocumentLoadSuccess = useCallback(
    ({ numPages }: { numPages: number }) => {
      setNumPages(numPages)
      setIsLoading(false)
    },
    []
  )

  const goToPrevPage = useCallback(() => {
    setPageNumber((prev) => Math.max(prev - 1, 1))
  }, [])

  const goToNextPage = useCallback(() => {
    setPageNumber((prev) => Math.min(prev + 1, numPages))
  }, [numPages])

  const zoomIn = useCallback(() => {
    setScale((prev) => Math.min(prev + 0.25, 3))
  }, [])

  const zoomOut = useCallback(() => {
    setScale((prev) => Math.max(prev - 0.25, 0.5))
  }, [])

  const commitPageInput = useCallback(() => {
    const parsed = Number.parseInt(pageInput, 10)
    if (!Number.isNaN(parsed) && parsed >= 1 && parsed <= numPages) {
      setPageNumber(parsed)
    } else {
      // Revert UI to current valid page if the user typed an invalid value.
      setPageInput(String(pageNumber))
    }
  }, [pageInput, numPages, pageNumber])

  const handlePageInputKeyDown = useCallback(
    (e: KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "Enter") {
        e.preventDefault()
        commitPageInput()
        ;(e.currentTarget as HTMLInputElement).blur()
      } else if (e.key === "Escape") {
        e.preventDefault()
        setPageInput(String(pageNumber))
        ;(e.currentTarget as HTMLInputElement).blur()
      }
    },
    [commitPageInput, pageNumber]
  )

  const handlePageInputBlur = useCallback(
    (_e: FocusEvent<HTMLInputElement>) => {
      commitPageInput()
    },
    [commitPageInput]
  )

  /* ---------------------------------------------------------------- */
  /*                      Bookmark action handlers                     */
  /* ---------------------------------------------------------------- */

  const handleSaveBookmark = useCallback(() => {
    bookmark.saveBookmark(pageNumber)
  }, [bookmark, pageNumber])

  const handleJumpToBookmark = useCallback(() => {
    const saved = bookmark.savedPage
    if (saved && saved >= 1 && saved <= numPages) {
      setPageNumber(saved)
    }
  }, [bookmark.savedPage, numPages])

  const handleOpenBookmarkImage = useCallback(() => {
    setBookmarkImageOpen(true)
  }, [])

  const handleClearBookmarkIcon = useCallback(() => {
    bookmark.setIcon(undefined)
  }, [bookmark])

  const handleClearBookmark = useCallback(() => {
    bookmark.clearBookmark()
  }, [bookmark])

  /* ---------------------------------------------------------------- */
  /*    Phase-18 — reading-time heartbeat (drives auto-ranked Top Books) */
  /* ---------------------------------------------------------------- */

  /*
   * We send a 5-second "I'm still reading" ping to the store while the
   * viewer is mounted AND the tab is visible. `document.hidden` gates
   * the interval so background tabs don't inflate numbers — if the
   * user tabs away we pause ticking and resume on return. Lean
   * dependency array so the interval doesn't churn on every state
   * update.
   */
  const lastTickRef = useRef<number>(Date.now())
  useEffect(() => {
    if (!onReadingTick) return
    if (typeof window === "undefined") return

    const TICK_MS = 5_000
    const send = () => {
      const now = Date.now()
      const delta = now - lastTickRef.current
      lastTickRef.current = now
      // Only attribute time when the tab is actually visible.
      if (!window.document.hidden && delta > 0 && delta < 60_000) {
        onReadingTick(delta)
      }
    }
    const id = window.setInterval(send, TICK_MS)
    const onVisibilityChange = () => {
      // Reset the anchor when coming back so pre-hidden time isn't
      // retroactively credited.
      lastTickRef.current = Date.now()
    }
    window.document.addEventListener("visibilitychange", onVisibilityChange)
    return () => {
      window.clearInterval(id)
      window.document.removeEventListener(
        "visibilitychange",
        onVisibilityChange
      )
    }
  }, [onReadingTick])

  /* ---------------------------------------------------------------- */
  /*                               Render                              */
  /* ---------------------------------------------------------------- */

  const pageHighlights = highlights.getHighlightsForPage(pageNumber)
  const tool = highlights.tool
  const isHighlightActive = tool === "highlight"
  const isEraserActive = tool === "eraser"

  return (
    <div
      className={cn(
        "fixed inset-0 z-50 flex flex-col",
        isDarkMode ? "bg-background" : "bg-gray-100"
      )}
    >
      <PDFToolbar
        title={document.name}
        isDarkMode={isDarkMode}
        scale={scale}
        onZoomIn={zoomIn}
        onZoomOut={zoomOut}
        pageNumber={pageNumber}
        numPages={numPages}
        onPrevPage={goToPrevPage}
        onNextPage={goToNextPage}
        pageInput={pageInput}
        onPageInputChange={setPageInput}
        onPageInputKeyDown={handlePageInputKeyDown}
        onPageInputBlur={handlePageInputBlur}
        tool={highlights.tool}
        color={highlights.color}
        onToolChange={highlights.setTool}
        onColorChange={highlights.setColor}
        savedPage={bookmark.savedPage}
        bookmarkIconUrl={bookmark.iconUrl}
        onSaveBookmark={handleSaveBookmark}
        onJumpToBookmark={handleJumpToBookmark}
        onCustomizeBookmark={handleOpenBookmarkImage}
        onClearBookmarkIcon={handleClearBookmarkIcon}
        onClearBookmark={handleClearBookmark}
        onPlayAudiobook={() => audio.playDocument(document)}
        isAudiobookActive={audio.track?.id === document.id}
        onClose={onClose}
      />

      {/*
        PDF content area.
        - `flex-1 min-h-0` lets <main> fill the remaining vertical space
          AND allow overflow (min-h-0 is required inside a flex parent).
        - `overflow-auto` enables native scroll in both axes when the
          zoomed PDF is larger than the viewport.
        - `data-lenis-prevent` keeps the global Lenis smooth-scroll hook
          from hijacking wheel / touch events here.
      */}
      <main
        ref={scrollContainerRef}
        data-lenis-prevent
        className={cn(
          "flex-1 min-h-0 overflow-auto pdf-scroll-container",
          isHighlightActive && "pdf-highlight-mode cursor-text",
          isEraserActive && "pdf-eraser-mode"
        )}
      >
        <div className="min-w-full min-h-full w-max flex items-start justify-center p-8">
          {/* The "paper" container. We keep the dark-mode invert filter
              on this element so the canvas + text layer + highlight
              overlay all get inverted together — otherwise our colored
              marks would float over an inverted page and clash. */}
          <div
            ref={pageWrapperRef}
            className={cn(
              "relative rounded-lg overflow-hidden shadow-2xl shrink-0",
              isDarkMode && "pdf-inverted"
            )}
          >
            {/* Ribbon overlay: visible only when the user is currently on
                their saved page. Uses the personalised icon when set,
                otherwise a simple accent stripe. `pointer-events-none`
                so it never blocks selection. */}
            {bookmark.savedPage === pageNumber && (
              <div
                className="pointer-events-none absolute top-0 right-5 z-10 flex flex-col items-center"
                aria-hidden="true"
              >
                {bookmark.iconUrl ? (
                  <span className="w-10 h-10 rounded-b-full overflow-hidden ring-2 ring-background shadow-lg bg-background">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={bookmark.iconUrl}
                      alt=""
                      className="w-full h-full object-cover"
                      draggable={false}
                    />
                  </span>
                ) : (
                  <span className="w-3 h-10 bg-accent rounded-b-sm shadow-md" />
                )}
              </div>
            )}

            {isLoading && (
              <div
                className={cn(
                  "flex items-center justify-center w-[600px] h-[800px]",
                  isDarkMode ? "bg-muted" : "bg-white"
                )}
              >
                <div className="animate-spin w-8 h-8 border-2 border-current border-t-transparent rounded-full" />
              </div>
            )}
            <Document
              file={document.url}
              onLoadSuccess={onDocumentLoadSuccess}
              options={PDF_DOCUMENT_OPTIONS}
              loading={null}
              className={cn(isLoading && "hidden")}
            >
              <Page
                pageNumber={pageNumber}
                scale={scale}
                renderTextLayer={true}
                renderAnnotationLayer={true}
              />
            </Document>

            {/* Highlight overlay — a sibling of the <Page>, positioned
                absolutely to match its bounds. Renders nothing when the
                page is still loading. */}
            {!isLoading && (
              <HighlightLayer
                pageNumber={pageNumber}
                highlights={pageHighlights}
                tool={highlights.tool}
                scale={scale}
                onAddHighlight={(rects) =>
                  highlights.addHighlight(pageNumber, rects)
                }
                onRemoveHighlight={highlights.removeHighlight}
                pageWrapperRef={pageWrapperRef}
              />
            )}

          </div>
        </div>
      </main>

      <BookmarkImageModal
        open={bookmarkImageOpen}
        onOpenChange={setBookmarkImageOpen}
        currentIcon={bookmark.iconUrl}
        onSave={(url) => bookmark.setIcon(url)}
        onRemove={() => bookmark.setIcon(undefined)}
      />

      {/*
        Phase-18 — the Pomodoro floating widget has been hoisted to the
        app root (see `app/page.tsx`). Rendering a second instance here
        would compete for drag position and — worse — mount a **new**
        `usePomodoro` hook, re-introducing the "timer restarts on
        navigation" bug we fixed in Phase 18. The widget is still
        visible over the PDF viewer because it's rendered above it in
        the stacking context (`z-40`) at the root.
      */}
    </div>
  )
}
