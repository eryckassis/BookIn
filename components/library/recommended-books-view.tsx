"use client"

/**
 * RecommendedBooksView (Phase-16)
 *
 * Personalised recommendations screen inside the Virtual Library.
 *
 * Key behaviours:
 *  - Heart button on every card toggles the book's "liked" state on the
 *    global store (`toggleLikeBook(id)`), driving the Liked view.
 *  - Recommendation engine re-orders the section list so that genres
 *    matching the user's liked books appear FIRST. When the user has no
 *    likes yet we fall back to the default curated order (trending).
 *  - Cards use the PixelTransition effect (Phase-17): on hover / focus
 *    the cover dissolves into a pixel grid and reveals the book's
 *    synopsis + a "Read now" CTA on the back.
 *  - A lightweight sub-nav inside the header lets the user flip to the
 *    Liked view without leaving the Recommendations screen.
 */

import { useMemo } from "react"
import { ArrowRight, Heart, Sparkles } from "lucide-react"
import Image from "next/image"
import { cn } from "@/lib/utils"
import { PixelTransition } from "@/components/effects/pixel-transition"
import {
  RECOMMENDATION_BOOKS,
  RECOMMENDATION_BOOK_BY_ID,
  uniqueGenres,
} from "@/lib/recommendation-books"
import type { LibraryView, RecommendationBook } from "@/types/pdf"
import { RecommendationsSubNav } from "./recommendations-sub-nav"

interface RecommendedBooksViewProps {
  /** Ids of books the user has liked, newest-first. */
  likedIds: string[]
  /** Toggle the like state for a book id. */
  onToggleLike: (id: string) => void
  /** Same-screen sub-nav — swap between "Recomendações" and "Curtidos". */
  onChangeView?: (view: LibraryView) => void
}

interface GenreSectionData {
  genre: string
  reason: string
  books: RecommendationBook[]
  isPriority: boolean
}

/* -------------------------------------------------------------------------- */
/*                          Recommendation engine                             */
/* -------------------------------------------------------------------------- */

/**
 * Derive the ordered list of genres the user prefers based on their
 * `likedIds`. Preserves "recency of first like per genre" so the most
 * recently explored genre appears first in the recommendations feed.
 */
function derivePreferredGenres(likedIds: string[]): string[] {
  const seen = new Set<string>()
  const ordered: string[] = []
  for (const id of likedIds) {
    const book = RECOMMENDATION_BOOK_BY_ID[id]
    if (!book) continue
    if (seen.has(book.genre)) continue
    seen.add(book.genre)
    ordered.push(book.genre)
  }
  return ordered
}

/**
 * Build the section list consumed by the view.
 *
 *  - When the user HAS liked books, priority genres come first and are
 *    decorated with a "Because you liked …" reason.
 *  - Remaining genres are appended as "Trending in …" so discovery
 *    continues regardless of the history depth.
 *  - When there's NO liked book, we fall back to a stable curated order
 *    with the default "Because you like …" copy (mirrors the Phase-15
 *    placeholder text so the view never looks empty on first paint).
 */
function buildSections(likedIds: string[]): GenreSectionData[] {
  const preferred = derivePreferredGenres(likedIds)
  const allGenres = uniqueGenres(RECOMMENDATION_BOOKS)
  const priorityGenres = preferred.filter((g) => allGenres.includes(g))
  const remainingGenres = allGenres.filter((g) => !priorityGenres.includes(g))

  const makeSection = (
    genre: string,
    isPriority: boolean
  ): GenreSectionData => ({
    genre,
    isPriority,
    reason: isPriority
      ? `Porque você curtiu livros de ${genre}.`
      : `Trending em ${genre} — descoberta guiada.`,
    books: RECOMMENDATION_BOOKS.filter((b) => b.genre === genre),
  })

  return [
    ...priorityGenres.map((g) => makeSection(g, true)),
    ...remainingGenres.map((g) => makeSection(g, false)),
  ]
}

/* -------------------------------------------------------------------------- */
/*                                View                                        */
/* -------------------------------------------------------------------------- */

export function RecommendedBooksView({
  likedIds,
  onToggleLike,
  onChangeView,
}: RecommendedBooksViewProps) {
  const sections = useMemo(() => buildSections(likedIds), [likedIds])
  const likedSet = useMemo(() => new Set(likedIds), [likedIds])
  const hasLikes = likedIds.length > 0

  return (
    <div className="px-8 pt-8 pb-16">
      {/* Sub-nav — stays visible above the hero so the user can always
          flip to Curtidos without scrolling. Rendered here (not in
          LibraryRoute) so the layout is consistent across nested views. */}
      {onChangeView && (
        <div className="flex justify-center mb-8">
          <RecommendationsSubNav
            value="recommendations"
            likedCount={likedIds.length}
            onChange={onChangeView}
          />
        </div>
      )}

      <div className="mb-10">
        <p className="text-xs uppercase tracking-[0.2em] text-[var(--sidebar-brand)] font-mono mb-2 inline-flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
          Curadoria personalizada
        </p>
        <h1 className="text-4xl md:text-5xl font-light tracking-tight mb-2 text-balance">
          Recomendações para você
        </h1>
        <p className="text-sm text-muted-foreground max-w-xl text-pretty">
          {hasLikes
            ? "Priorizamos gêneros que você já curtiu — e misturamos novidades para você descobrir."
            : "Curta alguns livros com o ícone de coração e as recomendações se adaptam aos seus gêneros preferidos."}
        </p>
      </div>

      <div className="flex flex-col gap-12">
        {sections.map((section) => (
          <GenreSection
            key={section.genre}
            section={section}
            likedSet={likedSet}
            onToggleLike={onToggleLike}
          />
        ))}
      </div>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/*                              Section + cards                               */
/* -------------------------------------------------------------------------- */

function GenreSection({
  section,
  likedSet,
  onToggleLike,
}: {
  section: GenreSectionData
  likedSet: Set<string>
  onToggleLike: (id: string) => void
}) {
  return (
    <section>
      <div className="flex items-baseline justify-between gap-4 mb-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-xl md:text-2xl font-medium">
              {section.genre}
            </h2>
            {section.isPriority && (
              <span
                className={cn(
                  "inline-flex items-center gap-1 px-2 py-0.5 rounded-full",
                  "text-[10px] font-mono uppercase tracking-[0.12em]",
                  "bg-[color:var(--sidebar-brand)]/15 text-[color:var(--sidebar-brand)]"
                )}
              >
                <Sparkles className="w-3 h-3" aria-hidden="true" />
                Para você
              </span>
            )}
          </div>
          <p className="text-sm text-muted-foreground mt-0.5">
            {section.reason}
          </p>
        </div>
      </div>

      <div
        className={cn(
          "grid gap-5",
          "grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-4"
        )}
      >
        {section.books.map((book) => (
          <BookCard
            key={book.id}
            book={book}
            isLiked={likedSet.has(book.id)}
            onToggleLike={() => onToggleLike(book.id)}
          />
        ))}
      </div>
    </section>
  )
}

interface BookCardProps {
  book: RecommendationBook
  isLiked: boolean
  onToggleLike: () => void
}

function BookCard({ book, isLiked, onToggleLike }: BookCardProps) {
  return (
    <article
      className={cn(
        "group flex flex-col rounded-xl overflow-hidden",
        "bg-card border border-border",
        "hover:border-[var(--sidebar-brand)]/60 hover:shadow-xl hover:shadow-black/20",
        "transition-all duration-200"
      )}
    >
      {/* Cover area driven by PixelTransition — 2:3 poster ratio */}
      <PixelTransition
        className="bg-muted"
        aspectRatio="150%"
        gridSize={7}
        pixelColor="var(--sidebar-brand)"
        animationStepDuration={0.32}
        unstyled
        firstContent={
          <CoverFront
            book={book}
            isLiked={isLiked}
            onToggleLike={onToggleLike}
          />
        }
        secondContent={
          <CoverBack
            book={book}
            isLiked={isLiked}
            onToggleLike={onToggleLike}
          />
        }
      />
      {/* Meta row — always visible; shows the liked state via the subtle
          fill on the heart dot in the tagline. */}
      <div className="p-4 flex flex-col gap-1">
        <h3 className="text-sm font-medium text-foreground line-clamp-1">
          {book.title}
        </h3>
        <p className="text-xs text-muted-foreground">{book.author}</p>
        <p className="text-xs text-[var(--sidebar-brand)] mt-1 line-clamp-1 flex items-center gap-1">
          {isLiked && (
            <Heart
              className="w-3 h-3 fill-[var(--sidebar-brand)] text-[var(--sidebar-brand)]"
              aria-hidden="true"
            />
          )}
          {book.tagline}
        </p>
      </div>
    </article>
  )
}

/* ------------------------------ Cover front ------------------------------- */

function CoverFront({
  book,
  isLiked,
  onToggleLike,
}: {
  book: RecommendationBook
  isLiked: boolean
  onToggleLike: () => void
}) {
  return (
    <div className="relative w-full h-full">
      <Image
        src={book.cover || "/placeholder.svg"}
        alt={`Capa de ${book.title}`}
        fill
        sizes="(max-width: 640px) 50vw, 25vw"
        className="object-cover"
      />
      <LikeButton isLiked={isLiked} onToggleLike={onToggleLike} />
    </div>
  )
}

/* ------------------------------- Cover back ------------------------------- */

function CoverBack({
  book,
  isLiked,
  onToggleLike,
}: {
  book: RecommendationBook
  isLiked: boolean
  onToggleLike: () => void
}) {
  return (
    <div
      className={cn(
        "relative w-full h-full flex flex-col",
        "bg-gradient-to-br from-[var(--sidebar-brand)] to-zinc-900 text-white",
        "p-4"
      )}
    >
      <span
        className={cn(
          "inline-flex self-start items-center px-2 py-0.5 rounded-full",
          "text-[10px] font-mono uppercase tracking-[0.14em]",
          "bg-white/15 text-white/90"
        )}
      >
        {book.genre}
      </span>
      <h4 className="mt-3 text-base font-semibold leading-tight text-balance">
        {book.title}
      </h4>
      <p className="text-[11px] text-white/70 mb-2">{book.author}</p>
      <p className="text-xs leading-relaxed text-white/85 line-clamp-5 text-pretty">
        {book.synopsis ?? book.tagline}
      </p>
      <div className="mt-auto flex items-center justify-between pt-3">
        <button
          type="button"
          className={cn(
            "inline-flex items-center gap-1.5 text-[11px] font-semibold",
            "px-3 py-1.5 rounded-full bg-white text-zinc-900",
            "hover:bg-white/90 transition-colors"
          )}
        >
          Ler agora
          <ArrowRight className="w-3 h-3" aria-hidden="true" />
        </button>
        <LikeButton
          isLiked={isLiked}
          onToggleLike={onToggleLike}
          variant="floating-dark"
        />
      </div>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/*                             Like heart button                              */
/* -------------------------------------------------------------------------- */

function LikeButton({
  isLiked,
  onToggleLike,
  variant = "overlay",
}: {
  isLiked: boolean
  onToggleLike: () => void
  variant?: "overlay" | "floating-dark"
}) {
  return (
    <button
      type="button"
      onClick={(e) => {
        /*
         * PixelTransition's container has both mouseenter/click + focus
         * handlers — stopping propagation here means a heart tap never
         * accidentally flips the card's transition state.
         */
        e.stopPropagation()
        onToggleLike()
      }}
      aria-label={
        isLiked ? "Remover dos curtidos" : "Adicionar aos curtidos"
      }
      aria-pressed={isLiked}
      className={cn(
        variant === "overlay"
          ? "absolute top-2.5 right-2.5 p-2 rounded-full shadow-md"
          : "p-2 rounded-full",
        variant === "overlay"
          ? isLiked
            ? "bg-rose-500 text-white hover:bg-rose-600"
            : "bg-black/55 text-white hover:bg-black/75"
          : isLiked
            ? "bg-rose-500 text-white hover:bg-rose-600"
            : "bg-white/15 text-white hover:bg-white/25",
        "transition-colors",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
      )}
    >
      <Heart
        className={cn(
          "w-3.5 h-3.5",
          isLiked && "fill-current"
        )}
        aria-hidden="true"
      />
    </button>
  )
}
