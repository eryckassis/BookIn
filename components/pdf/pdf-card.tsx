"use client"

import { useRef } from "react"
import { Pencil, Bookmark, ChevronRight, Play } from "lucide-react"
import { useGSAP } from "@gsap/react"
import gsap from "gsap"
import { cn } from "@/lib/utils"
import type { PDFDocument } from "@/types/pdf"

gsap.registerPlugin(useGSAP)

interface PDFCardProps {
  document: PDFDocument
  onOpen: () => void
  onToggleFavorite: () => void
  onEdit?: () => void
  isFavorited: boolean
  isDarkMode: boolean
}

/**
 * Card layout (matches the new reference):
 *   - Preview on top (PDF thumbnail inside an inverted-color container
 *     so black ink becomes readable against the dark theme).
 *   - Overlay action buttons pinned top-right: View + Favorite.
 *   - Bottom row: name aligned left, chevron-in-dark-circle aligned right
 *     that acts as the primary open trigger.
 */
export function PDFCard({
  document,
  onOpen,
  onToggleFavorite,
  onEdit,
  isFavorited,
  isDarkMode,
}: PDFCardProps) {
  const cardRef = useRef<HTMLElement>(null)
  const chevronRef = useRef<HTMLButtonElement>(null)

  // Scoped GSAP setup: returns contextSafe helpers + handles cleanup per-card.
  // We DO NOT use global selectors. Every tween targets this card's chevron ref only.
  const { contextSafe } = useGSAP(
    () => {
      // No-op on mount — initial hidden state comes from Tailwind classes on the
      // element itself (opacity-0 + -translate-x-2). Relying on CSS for the
      // initial frame prevents FOUC where chevrons flash visible before
      // GSAP mounts, which is what caused the cross-card "leak".
    },
    { scope: cardRef }
  )

  const handleMouseEnter = contextSafe(() => {
    if (!chevronRef.current) return
    gsap.to(chevronRef.current, {
      opacity: 1,
      x: 0,
      duration: 0.25,
      ease: "power2.out",
      overwrite: "auto",
    })
  })

  const handleMouseLeave = contextSafe(() => {
    if (!chevronRef.current) return
    gsap.to(chevronRef.current, {
      opacity: 0,
      x: -8,
      duration: 0.2,
      ease: "power2.in",
      overwrite: "auto",
    })
  })

  const handleEditClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (onEdit) onEdit()
  }

  const handleFavoriteClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    onToggleFavorite()
  }

  return (
    <article
      ref={cardRef}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-2xl",
        "border border-border/60 bg-card",
        "transition-all duration-300",
        "hover:border-border hover:shadow-xl hover:-translate-y-0.5"
      )}
    >
      {/* Thumbnail */}
      <button
        type="button"
        onClick={onOpen}
        className={cn(
          "relative block w-full aspect-[4/3] overflow-hidden",
          "focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        )}
        aria-label={`Open ${document.name}`}
      >
        {document.thumbnail ? (
          // External thumbnails (not PDF renders) don't get inverted.
          <img
            src={document.thumbnail || "/placeholder.svg"}
            alt=""
            className={cn(
              "w-full h-full object-cover",
              "transition-transform duration-500 group-hover:scale-[1.03]"
            )}
            crossOrigin="anonymous"
          />
        ) : (
          // PDF previews inherit the color-inversion rule from the theme.
          <div
            className={cn(
              "w-full h-full flex items-center justify-center bg-muted",
              isDarkMode && "pdf-inverted"
            )}
          >
            <span className="text-4xl font-bold text-muted-foreground">
              PDF
            </span>
          </div>
        )}

        {/* Video-style indicator for applicable items */}
        {document.name.toLowerCase().includes("video") ||
        document.name.toLowerCase().includes("player") ? (
          <span
            className={cn(
              "absolute top-3 left-3 p-1.5 rounded-full bg-black/60",
              "pointer-events-none"
            )}
          >
            <Play className="w-3.5 h-3.5 text-white fill-white" />
          </span>
        ) : null}

        {/* Soft darken on hover to lift the overlay buttons */}
        <span
          className={cn(
            "absolute inset-0 pointer-events-none",
            "bg-gradient-to-t from-black/10 via-transparent to-black/15",
            "opacity-0 group-hover:opacity-100 transition-opacity duration-300"
          )}
          aria-hidden="true"
        />
      </button>

      {/* Overlay actions (top-right) */}
      <div
        className={cn(
          "absolute top-3 right-3 flex items-center gap-1.5",
          "opacity-0 translate-y-1 pointer-events-none",
          "group-hover:opacity-100 group-hover:translate-y-0 group-hover:pointer-events-auto",
          "focus-within:opacity-100 focus-within:translate-y-0 focus-within:pointer-events-auto",
          "transition-all duration-200"
        )}
      >
        <button
          type="button"
          onClick={handleEditClick}
          aria-label="Edit"
          className={cn(
            "p-2 rounded-lg bg-background/90 backdrop-blur",
            "border border-border/60",
            "hover:bg-background hover:text-accent",
            "transition-colors"
          )}
        >
          <Pencil className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={handleFavoriteClick}
          aria-label={isFavorited ? "Remove from favorites" : "Add to favorites"}
          aria-pressed={isFavorited}
          className={cn(
            "p-2 rounded-lg bg-background/90 backdrop-blur",
            "border border-border/60 transition-colors",
            isFavorited
              ? "text-accent border-accent/50"
              : "hover:bg-background hover:text-accent"
          )}
        >
          <Bookmark
            className={cn("w-4 h-4", isFavorited && "fill-current")}
          />
        </button>
      </div>

      {/* Persistent favorite indicator (visible even without hover) */}
      {isFavorited && (
        <span
          aria-hidden="true"
          className={cn(
            "absolute top-3 left-3 w-2 h-2 rounded-full bg-accent",
            "shadow-[0_0_0_3px_rgba(0,0,0,0.25)]"
          )}
        />
      )}

      {/* Bottom row: name + open trigger */}
      <div className="flex items-center gap-3 px-4 py-3.5 border-t border-border/40">
        <h3
          className="flex-1 min-w-0 text-sm font-medium text-foreground truncate"
          title={document.name}
        >
          {document.name}
        </h3>
        <button
          ref={chevronRef}
          type="button"
          onClick={onOpen}
          aria-label={`Open ${document.name}`}
          // Initial hidden state via Tailwind prevents FOUC before GSAP mounts.
          // GSAP only toggles opacity/x on hover via the scoped handlers above.
          className={cn(
            "shrink-0 w-8 h-8 rounded-full",
            "flex items-center justify-center",
            "bg-foreground text-background border border-foreground",
            "opacity-0 -translate-x-2 will-change-transform"
          )}
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </article>
  )
}
