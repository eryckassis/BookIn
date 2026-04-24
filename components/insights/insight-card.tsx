"use client"

/**
 * InsightCard
 *
 * The sticky-note atom on the Mural canvas. Phase-21 ditches the
 * auto-generated flashcard flow and lets the reader author every
 * card manually — so the card has to carry a bit more UI weight
 * than its predecessor:
 *
 *  - the body text (rendered in the user's chosen typeface)
 *  - a subdued "Source" caption
 *  - hover-revealed Edit / Delete affordances
 *  - an optional category chip in the bottom-left corner
 *
 * Performance
 * -----------
 * The Mural can hold hundreds of cards, so each card ships an
 * `IntersectionObserver` that skips rendering the heavy body until
 * the card actually enters the viewport. The outer shell still
 * renders (to preserve layout + drag handles), but the interior is
 * swapped for a lightweight placeholder while off-screen. Cards
 * re-hydrate when scrolled back into view.
 *
 * This component is intentionally **positionless** — it fills its
 * parent (the `<Rnd>` wrapper in InsightsMural). That keeps the
 * drag + render responsibilities cleanly separated.
 */

import { useEffect, useRef, useState } from "react"
import { Pencil, Trash2, Tag } from "lucide-react"
import { cn } from "@/lib/utils"
import {
  getInsightCardColor,
  type InsightCardData,
  type InsightCategory,
} from "@/types/pdf"

interface InsightCardProps {
  card: InsightCardData
  category: InsightCategory | null
  onEdit: (id: string) => void
  onDelete: (id: string) => void
  /** Dimmed when a category filter excludes this card. */
  isDimmed?: boolean
}

const FONT_CLASS: Record<InsightCardData["font"], string> = {
  sans: "font-sans",
  serif: "font-serif",
  mono: "font-mono",
}

export function InsightCard({
  card,
  category,
  onEdit,
  onDelete,
  isDimmed = false,
}: InsightCardProps) {
  const color = getInsightCardColor(card.colorId)

  /* Intersection Observer — only hydrate the heavy body while the
     card is actually on-screen. We start in "visible" state when the
     browser hasn't got IO yet (SSR safety + very old browsers). */
  const rootRef = useRef<HTMLDivElement | null>(null)
  const [isVisible, setIsVisible] = useState<boolean>(
    typeof IntersectionObserver === "undefined"
  )

  useEffect(() => {
    const node = rootRef.current
    if (!node || typeof IntersectionObserver === "undefined") return

    const io = new IntersectionObserver(
      ([entry]) => setIsVisible(entry.isIntersecting),
      {
        // 200px buffer so cards hydrate before the user sees them —
        // avoids visible "pop-in" during fast scrolls.
        rootMargin: "200px",
        threshold: 0,
      }
    )
    io.observe(node)
    return () => io.disconnect()
  }, [])

  return (
    <div
      ref={rootRef}
      className={cn(
        "group relative w-full h-full rounded-xl overflow-hidden",
        "border border-white/5 shadow-lg",
        "transition-opacity duration-300",
        isDimmed && "opacity-20 pointer-events-none"
      )}
      style={{
        backgroundColor: color.bg,
        color: color.fg,
      }}
      role="article"
      aria-label={`Insight: ${card.content.slice(0, 60)}`}
    >
      {/* Subtle grain / inner stroke so the card reads as a physical
          note against the mural background. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-xl"
        style={{
          boxShadow: "inset 0 1px 0 rgba(255,255,255,0.04)",
        }}
      />

      {isVisible ? (
        <div className="relative flex flex-col h-full p-4 gap-3">
          {/* Body — the user's note. Flex-1 so the footer sticks. */}
          <p
            className={cn(
              "flex-1 text-sm leading-relaxed whitespace-pre-wrap break-words text-pretty overflow-hidden",
              FONT_CLASS[card.font]
            )}
          >
            {card.content}
          </p>

          {/* Footer — source + optional category chip. */}
          <footer className="flex items-center justify-between gap-2 text-[11px]">
            {card.source ? (
              <span
                className="truncate opacity-70"
                style={{ color: color.fg }}
                title={card.source}
              >
                {card.source}
              </span>
            ) : (
              <span className="opacity-40 italic">Sem fonte</span>
            )}
            {category && (
              <span
                className={cn(
                  "inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full",
                  "border border-white/10 bg-black/20 shrink-0"
                )}
                style={{
                  color: category.color ?? color.fg,
                }}
              >
                <Tag className="w-3 h-3" aria-hidden="true" />
                <span className="truncate max-w-[8rem]">{category.name}</span>
              </span>
            )}
          </footer>

          {/* Hover actions — Edit / Delete. We stop propagation on
              mousedown so clicks don't also start a drag on the
              parent Rnd wrapper. */}
          <div
            className={cn(
              "absolute top-2 right-2 flex items-center gap-1",
              "opacity-0 group-hover:opacity-100 focus-within:opacity-100",
              "transition-opacity"
            )}
            onMouseDown={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                onEdit(card.id)
              }}
              className={cn(
                "inline-flex items-center justify-center w-7 h-7 rounded-md",
                "bg-black/30 hover:bg-black/50 transition-colors",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
              )}
              aria-label="Editar insight"
              title="Editar"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                onDelete(card.id)
              }}
              className={cn(
                "inline-flex items-center justify-center w-7 h-7 rounded-md",
                "bg-black/30 hover:bg-red-500/60 transition-colors",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
              )}
              aria-label="Deletar insight"
              title="Deletar"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      ) : (
        /* Off-screen placeholder — same chrome, no body. Cheap to
           render and preserves the mural's visual rhythm during
           fast scrolls. */
        <div className="w-full h-full" aria-hidden="true" />
      )}
    </div>
  )
}
