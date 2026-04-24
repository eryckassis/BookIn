"use client"

/**
 * PDFToolbar
 *
 * Presentational toolbar rendered at the top of the PDF viewer. It is
 * a pure view: every stateful behaviour lives in the viewer (zoom,
 * pagination, highlights) or in its owning hooks — the toolbar just
 * receives props and raises callbacks.
 *
 * Keeping the toolbar in its own file keeps the viewer's JSX tractable
 * and makes it trivial to restyle independently.
 */

import { type KeyboardEvent, type FocusEvent } from "react"
import {
  X,
  ZoomIn,
  ZoomOut,
  ChevronLeft,
  ChevronRight,
  Download,
  Headphones,
  Maximize2,
  Highlighter,
  Eraser,
  Bookmark,
  BookmarkCheck,
  ChevronDown,
  Image as ImageIcon,
  Trash2,
  ArrowRight,
} from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"
import {
  HIGHLIGHT_COLORS,
  type HighlightTool,
} from "@/hooks/use-pdf-highlights"

export interface PDFToolbarProps {
  title: string
  isDarkMode: boolean

  // Zoom
  scale: number
  onZoomIn: () => void
  onZoomOut: () => void

  // Pagination
  pageNumber: number
  numPages: number
  onPrevPage: () => void
  onNextPage: () => void

  // Jump-to-page input
  pageInput: string
  onPageInputChange: (value: string) => void
  onPageInputKeyDown: (e: KeyboardEvent<HTMLInputElement>) => void
  onPageInputBlur: (e: FocusEvent<HTMLInputElement>) => void

  // Highlighter
  tool: HighlightTool
  color: string
  onToolChange: (tool: HighlightTool) => void
  onColorChange: (color: string) => void

  // Bookmark
  savedPage: number | null
  bookmarkIconUrl?: string
  onSaveBookmark: () => void
  onJumpToBookmark: () => void
  onCustomizeBookmark: () => void
  onClearBookmarkIcon: () => void
  onClearBookmark: () => void

  /**
   * Phase-18 — "Play audiobook" button. Hands the currently-open PDF
   * back to the parent so it can dispatch `playDocument(doc)` on the
   * global audio-player context. Optional so existing tests can mount
   * the toolbar without it.
   */
  onPlayAudiobook?: () => void
  /**
   * Phase-18 — whether the current document is already the track
   * playing in the bottom bar. When true the button is highlighted
   * (think: Spotify's "now playing" green pulse).
   */
  isAudiobookActive?: boolean

  // Misc
  onClose: () => void
}

/**
 * Compact button primitive used throughout the toolbar. Centralises the
 * icon-button look so the whole bar stays visually consistent.
 */
function ToolbarButton({
  isDarkMode,
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { isDarkMode: boolean }) {
  return (
    <button
      {...props}
      className={cn(
        "p-2 rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed",
        isDarkMode ? "hover:bg-muted" : "hover:bg-gray-100",
        className
      )}
    />
  )
}

export function PDFToolbar({
  title,
  isDarkMode,

  scale,
  onZoomIn,
  onZoomOut,

  pageNumber,
  numPages,
  onPrevPage,
  onNextPage,

  pageInput,
  onPageInputChange,
  onPageInputKeyDown,
  onPageInputBlur,

  tool,
  color,
  onToolChange,
  onColorChange,

  savedPage,
  bookmarkIconUrl,
  onSaveBookmark,
  onJumpToBookmark,
  onCustomizeBookmark,
  onClearBookmarkIcon,
  onClearBookmark,

  onPlayAudiobook,
  isAudiobookActive = false,

  onClose,
}: PDFToolbarProps) {
  const isOnSavedPage = savedPage !== null && savedPage === pageNumber
  const hasBookmark = savedPage !== null
  const bookmarkActive = hasBookmark && isOnSavedPage

  return (
    <header
      className={cn(
        "flex items-center justify-between gap-4 px-6 py-4 border-b shrink-0",
        isDarkMode ? "bg-card border-border" : "bg-white border-gray-200"
      )}
    >
      {/* ----------------------------- Left side ----------------------------- */}
      <div className="flex items-center gap-4 min-w-0">
        <ToolbarButton
          isDarkMode={isDarkMode}
          onClick={onClose}
          aria-label="Close PDF viewer"
        >
          <X className="w-5 h-5" />
        </ToolbarButton>
        <h2
          className={cn(
            "text-lg font-medium truncate max-w-md",
            isDarkMode ? "text-foreground" : "text-gray-900"
          )}
        >
          {title}
        </h2>
      </div>

      {/* ----------------------------- Controls ------------------------------ */}
      <div className="flex items-center gap-2 flex-wrap justify-end">
        {/* Zoom cluster */}
        <div
          className={cn(
            "flex items-center gap-1 px-2 py-1 rounded-lg",
            isDarkMode ? "bg-muted" : "bg-gray-100"
          )}
        >
          <button
            onClick={onZoomOut}
            className={cn(
              "p-1.5 rounded transition-colors",
              isDarkMode ? "hover:bg-sidebar-hover" : "hover:bg-gray-200"
            )}
            disabled={scale <= 0.5}
            aria-label="Zoom out"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="text-sm font-medium px-2 min-w-[4rem] text-center">
            {Math.round(scale * 100)}%
          </span>
          <button
            onClick={onZoomIn}
            className={cn(
              "p-1.5 rounded transition-colors",
              isDarkMode ? "hover:bg-sidebar-hover" : "hover:bg-gray-200"
            )}
            disabled={scale >= 3}
            aria-label="Zoom in"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
        </div>

        {/* Pagination cluster */}
        <div
          className={cn(
            "flex items-center gap-1 px-2 py-1 rounded-lg",
            isDarkMode ? "bg-muted" : "bg-gray-100"
          )}
        >
          <button
            onClick={onPrevPage}
            className={cn(
              "p-1.5 rounded transition-colors",
              isDarkMode ? "hover:bg-sidebar-hover" : "hover:bg-gray-200"
            )}
            disabled={pageNumber <= 1}
            aria-label="Previous page"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-sm font-medium px-2 min-w-[5rem] text-center">
            {pageNumber} / {numPages}
          </span>
          <button
            onClick={onNextPage}
            className={cn(
              "p-1.5 rounded transition-colors",
              isDarkMode ? "hover:bg-sidebar-hover" : "hover:bg-gray-200"
            )}
            disabled={pageNumber >= numPages}
            aria-label="Next page"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Jump-to-page input */}
        <label
          className={cn(
            "flex items-center gap-2 px-3 py-1 rounded-lg",
            isDarkMode ? "bg-muted" : "bg-gray-100"
          )}
        >
          <span className="sr-only">Jump to page</span>
          <input
            type="number"
            inputMode="numeric"
            min={1}
            max={numPages || undefined}
            value={pageInput}
            onChange={(e) => onPageInputChange(e.target.value)}
            onKeyDown={onPageInputKeyDown}
            onBlur={onPageInputBlur}
            placeholder="Ir para página..."
            className={cn(
              "w-32 bg-transparent outline-none text-sm font-medium",
              "placeholder:font-normal",
              isDarkMode
                ? "text-foreground placeholder:text-muted-foreground"
                : "text-gray-900 placeholder:text-gray-500"
            )}
            aria-label="Jump to page"
          />
        </label>

        {/* Highlighter cluster: tool toggle + color palette + eraser */}
        <div
          className={cn(
            "flex items-center gap-1 px-1.5 py-1 rounded-lg",
            isDarkMode ? "bg-muted" : "bg-gray-100"
          )}
        >
          <button
            onClick={() =>
              onToolChange(tool === "highlight" ? null : "highlight")
            }
            aria-pressed={tool === "highlight"}
            aria-label="Toggle highlighter"
            title="Highlighter"
            className={cn(
              "p-1.5 rounded transition-colors",
              tool === "highlight"
                ? "bg-yellow-300 text-gray-900 hover:bg-yellow-200"
                : isDarkMode
                  ? "hover:bg-sidebar-hover"
                  : "hover:bg-gray-200"
            )}
          >
            <Highlighter className="w-4 h-4" />
          </button>

          {/* Color palette — only visible when highlighter tool active */}
          {tool === "highlight" && (
            <div
              className="flex items-center gap-1 pl-1 border-l border-border/60"
              role="radiogroup"
              aria-label="Highlight color"
            >
              {HIGHLIGHT_COLORS.map((c) => {
                const isActive = c.value === color
                return (
                  <button
                    key={c.id}
                    type="button"
                    role="radio"
                    aria-checked={isActive}
                    aria-label={c.label}
                    title={c.label}
                    onClick={() => onColorChange(c.value)}
                    className={cn(
                      "w-5 h-5 rounded-full transition-transform",
                      isActive
                        ? "ring-2 ring-offset-2 ring-foreground scale-110"
                        : "hover:scale-110",
                      isDarkMode
                        ? "ring-offset-muted"
                        : "ring-offset-gray-100"
                    )}
                    style={{ backgroundColor: c.value }}
                  />
                )
              })}
            </div>
          )}

          <button
            onClick={() => onToolChange(tool === "eraser" ? null : "eraser")}
            aria-pressed={tool === "eraser"}
            aria-label="Toggle eraser"
            title="Eraser"
            className={cn(
              "p-1.5 rounded transition-colors ml-1",
              tool === "eraser"
                ? "bg-destructive/20 text-destructive hover:bg-destructive/30"
                : isDarkMode
                  ? "hover:bg-sidebar-hover"
                  : "hover:bg-gray-200"
            )}
          >
            <Eraser className="w-4 h-4" />
          </button>
        </div>

        {/* Bookmark cluster — main button + actions dropdown */}
        <div
          className={cn(
            "flex items-stretch rounded-lg overflow-hidden",
            isDarkMode ? "bg-muted" : "bg-gray-100"
          )}
        >
          <button
            onClick={onSaveBookmark}
            aria-pressed={bookmarkActive}
            aria-label={
              bookmarkActive
                ? `Bookmarked on this page`
                : hasBookmark
                  ? `Update bookmark to page ${pageNumber}`
                  : `Save current page as bookmark`
            }
            title={
              bookmarkActive
                ? "Bookmarked (click to move to this page)"
                : hasBookmark
                  ? `Move bookmark here (was page ${savedPage})`
                  : "Save current page"
            }
            className={cn(
              "flex items-center gap-2 px-2.5 py-1.5 transition-colors",
              bookmarkActive
                ? "bg-accent text-accent-foreground"
                : isDarkMode
                  ? "hover:bg-sidebar-hover"
                  : "hover:bg-gray-200"
            )}
          >
            {bookmarkIconUrl ? (
              // Personalized icon — rendered as <img> so GIFs animate.
              <span
                className={cn(
                  "relative inline-flex w-6 h-6 rounded-full overflow-hidden",
                  "ring-1 ring-border/60 bg-background shrink-0"
                )}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={bookmarkIconUrl}
                  alt=""
                  className="absolute inset-0 w-full h-full object-cover"
                  draggable={false}
                />
              </span>
            ) : bookmarkActive ? (
              <BookmarkCheck className="w-4 h-4" />
            ) : (
              <Bookmark className="w-4 h-4" />
            )}
            <span className="text-xs font-medium">
              {hasBookmark ? `Pg ${savedPage}` : "Save"}
            </span>
          </button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                aria-label="Bookmark options"
                className={cn(
                  "flex items-center px-1.5 border-l transition-colors",
                  isDarkMode
                    ? "border-border/60 hover:bg-sidebar-hover"
                    : "border-gray-200 hover:bg-gray-200"
                )}
              >
                <ChevronDown className="w-3.5 h-3.5" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-[14rem]">
              {hasBookmark && !isOnSavedPage && (
                <DropdownMenuItem onSelect={onJumpToBookmark}>
                  <ArrowRight className="w-3.5 h-3.5" />
                  Go to page {savedPage}
                </DropdownMenuItem>
              )}
              <DropdownMenuItem onSelect={onCustomizeBookmark}>
                <ImageIcon className="w-3.5 h-3.5" />
                Customize icon...
              </DropdownMenuItem>
              {bookmarkIconUrl && (
                <DropdownMenuItem onSelect={onClearBookmarkIcon}>
                  <X className="w-3.5 h-3.5" />
                  Remove custom icon
                </DropdownMenuItem>
              )}
              {hasBookmark && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onSelect={onClearBookmark}
                    variant="destructive"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Clear bookmark
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* Phase-18 — Audiobook launcher. Hands the current document to
            the global audio player context; the bar slides up from the
            bottom of the viewport. When this doc is already the active
            track, the button pulses in the brand color to act as a
            "now playing" indicator. */}
        {onPlayAudiobook && (
          <button
            type="button"
            onClick={onPlayAudiobook}
            aria-pressed={isAudiobookActive}
            aria-label={
              isAudiobookActive
                ? "Audiobook currently playing"
                : "Play audiobook version"
            }
            title={
              isAudiobookActive
                ? "Now playing in bottom bar"
                : "Play as audiobook"
            }
            className={cn(
              "flex items-center gap-2 px-3 py-1.5 rounded-lg transition-colors",
              isAudiobookActive
                ? "bg-[color:var(--sidebar-brand)] text-white hover:opacity-90"
                : isDarkMode
                  ? "bg-muted hover:bg-sidebar-hover"
                  : "bg-gray-100 hover:bg-gray-200"
            )}
          >
            <Headphones className="w-4 h-4" />
            <span className="text-xs font-semibold uppercase tracking-wide hidden lg:inline">
              {isAudiobookActive ? "Playing" : "Audiobook"}
            </span>
            {isAudiobookActive && (
              <span
                aria-hidden="true"
                className="relative flex w-2 h-2"
              >
                <span className="absolute inset-0 rounded-full bg-white animate-ping opacity-70" />
                <span className="relative rounded-full bg-white w-2 h-2" />
              </span>
            )}
          </button>
        )}

        {/* Misc actions */}
        <ToolbarButton isDarkMode={isDarkMode} aria-label="Download">
          <Download className="w-5 h-5" />
        </ToolbarButton>
        <ToolbarButton isDarkMode={isDarkMode} aria-label="Fullscreen">
          <Maximize2 className="w-5 h-5" />
        </ToolbarButton>
      </div>
    </header>
  )
}
