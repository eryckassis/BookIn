"use client"

import { PlaySquare } from "lucide-react"
import { useInViewOnce } from "@/hooks/use-in-view-once"
import { cn } from "@/lib/utils"
import { getGenreLabel, type PDFDocument } from "@/types/pdf"

interface TopBooksSectionProps {
  books: PDFDocument[]
  /** Clicking a row opens the edit modal for quick in-place updates. */
  onEdit?: (doc: PDFDocument) => void
}

/**
 * TopBooksSection
 *
 * Spotify-style "Top tracks this month" list, adapted for books. Each row
 * contains: rank number + cover thumbnail + bold title + `PlaySquare` icon
 * with the author • genre subtitle. Shows a "Show all" trigger to the right
 * of the header.
 *
 * Performance: the section itself is wrapped in `useInViewOnce`, and every
 * row lazy-loads its thumbnail via the native `loading="lazy"` attribute.
 * The entrance animation only fires once, after the section first enters
 * the viewport, keeping idle scroll cost at zero.
 */
export function TopBooksSection({ books, onEdit }: TopBooksSectionProps) {
  const { ref, inView } = useInViewOnce<HTMLElement>({
    rootMargin: "0px 0px -10% 0px",
    threshold: 0.1,
  })

  if (books.length === 0) return null

  return (
    <section
      ref={ref}
      aria-labelledby="top-books-heading"
      className={cn(
        "mt-12 transition-[opacity,transform] duration-700 ease-out",
        inView
          ? "opacity-100 translate-y-0"
          : "opacity-0 translate-y-6"
      )}
    >
      {/* Header row */}
      <header className="flex items-start justify-between gap-4 mb-5">
        <div className="min-w-0">
          <h2
            id="top-books-heading"
            className="text-2xl md:text-[1.75rem] font-bold tracking-tight text-foreground"
          >
            Top Books on this month
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            Only visible to you
          </p>
        </div>
        <button
          type="button"
          className={cn(
            "text-xs font-semibold uppercase tracking-wide",
            "text-muted-foreground hover:text-foreground transition-colors"
          )}
        >
          Show all
        </button>
      </header>

      {/* Rows */}
      <ol className="flex flex-col">
        {books.map((book, index) => (
          <TopBookRow
            key={book.id}
            book={book}
            rank={index + 1}
            onEdit={onEdit}
          />
        ))}
      </ol>
    </section>
  )
}

/* -------------------------------------------------------------------------- */
/*                              Internal helpers                              */
/* -------------------------------------------------------------------------- */

interface TopBookRowProps {
  book: PDFDocument
  rank: number
  onEdit?: (doc: PDFDocument) => void
}

function TopBookRow({ book, rank, onEdit }: TopBookRowProps) {
  // Each row lazy-reveals individually so long lists stay light on paint.
  const { ref, inView } = useInViewOnce<HTMLLIElement>({
    rootMargin: "0px 0px -5% 0px",
    threshold: 0.08,
  })

  const subtitle = [
    book.genre ? getGenreLabel(book.genre) : null,
    book.author,
  ]
    .filter(Boolean)
    .join(" \u2022 ")

  return (
    <li
      ref={ref}
      className={cn(
        "group flex items-center gap-4 px-2 md:px-4 py-2 rounded-lg",
        "hover:bg-sidebar-hover/60 transition-all",
        "duration-500 ease-out",
        inView
          ? "opacity-100 translate-y-0"
          : "opacity-0 translate-y-2"
      )}
      style={{
        transitionDelay: inView ? `${Math.min(rank - 1, 6) * 40}ms` : "0ms",
      }}
    >
      {/* Rank */}
      <span className="w-4 text-center text-sm text-muted-foreground tabular-nums shrink-0">
        {rank}
      </span>

      {/* Cover */}
      <span
        className={cn(
          "shrink-0 w-12 h-12 md:w-14 md:h-14 rounded",
          "bg-muted overflow-hidden"
        )}
      >
        {book.thumbnail ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={book.thumbnail}
            alt=""
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover"
            draggable={false}
          />
        ) : (
          <span className="flex w-full h-full items-center justify-center text-xs font-bold text-muted-foreground">
            PDF
          </span>
        )}
      </span>

      {/* Title + subtitle */}
      <button
        type="button"
        onClick={() => onEdit?.(book)}
        className="flex-1 min-w-0 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded"
      >
        <p className="text-sm md:text-base font-semibold text-foreground truncate">
          {book.name}
        </p>
        {subtitle && (
          <p className="text-xs md:text-sm text-muted-foreground truncate flex items-center gap-1.5 mt-0.5">
            <PlaySquare
              className="w-3.5 h-3.5 shrink-0 opacity-80"
              aria-hidden="true"
            />
            <span className="truncate">{subtitle}</span>
          </p>
        )}
      </button>
    </li>
  )
}
