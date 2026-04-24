"use client"

/**
 * LikedBooksView (Phase-16)
 *
 * Dedicated sub-view of the Virtual Library that lists every book the
 * user has personally "liked" from the Recommendations feed.
 *
 * Behaviour:
 *  - Resolves persisted ids back into full `RecommendationBook` records
 *    using the shared catalog (`RECOMMENDATION_BOOK_BY_ID`).
 *  - Empty state gently nudges the user back into Recommendations so
 *    they can curate their list.
 *  - Every card mirrors the Recommendations cards — same
 *    PixelTransition reveal, same functional heart — so the interaction
 *    model is identical across views.
 */

import { useMemo } from "react"
import { ArrowRight, Heart, HeartOff } from "lucide-react"
import Image from "next/image"
import { cn } from "@/lib/utils"
import { PixelTransition } from "@/components/effects/pixel-transition"
import { RECOMMENDATION_BOOK_BY_ID } from "@/lib/recommendation-books"
import type { LibraryView, RecommendationBook } from "@/types/pdf"
import { RecommendationsSubNav } from "./recommendations-sub-nav"

interface LikedBooksViewProps {
  likedIds: string[]
  onToggleLike: (id: string) => void
  onChangeView: (view: LibraryView) => void
}

export function LikedBooksView({
  likedIds,
  onToggleLike,
  onChangeView,
}: LikedBooksViewProps) {
  // Resolve ids → books, preserving like-order (newest first).
  const likedBooks = useMemo<RecommendationBook[]>(
    () =>
      likedIds
        .map((id) => RECOMMENDATION_BOOK_BY_ID[id])
        .filter((b): b is RecommendationBook => Boolean(b)),
    [likedIds]
  )

  // Derived stats for the header.
  const genres = useMemo(() => {
    const set = new Set(likedBooks.map((b) => b.genre))
    return Array.from(set)
  }, [likedBooks])

  return (
    <div className="px-8 pt-8 pb-16">
      <div className="flex justify-center mb-8">
        <RecommendationsSubNav
          value="liked"
          likedCount={likedBooks.length}
          onChange={onChangeView}
        />
      </div>

      <div className="mb-10">
        <p className="text-xs uppercase tracking-[0.2em] text-rose-500 font-mono mb-2 inline-flex items-center gap-1.5">
          <Heart
            className="w-3.5 h-3.5 fill-rose-500"
            aria-hidden="true"
          />
          Sua seleção
        </p>
        <h1 className="text-4xl md:text-5xl font-light tracking-tight mb-2 text-balance">
          Curtidos
        </h1>
        <p className="text-sm text-muted-foreground max-w-xl text-pretty">
          {likedBooks.length === 0
            ? "Você ainda não curtiu nenhum livro. Explore as Recomendações e toque no coração dos títulos que chamarem sua atenção."
            : `${likedBooks.length} ${
                likedBooks.length === 1 ? "livro curtido" : "livros curtidos"
              }${
                genres.length > 0
                  ? ` em ${genres.length} ${
                      genres.length === 1 ? "gênero" : "gêneros"
                    }`
                  : ""
              }.`}
        </p>
      </div>

      {likedBooks.length === 0 ? (
        <EmptyLikedState onChangeView={onChangeView} />
      ) : (
        <div
          className={cn(
            "grid gap-5",
            "grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5"
          )}
        >
          {likedBooks.map((book) => (
            <LikedBookCard
              key={book.id}
              book={book}
              onToggleLike={() => onToggleLike(book.id)}
            />
          ))}
        </div>
      )}
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/*                                  Pieces                                    */
/* -------------------------------------------------------------------------- */

function EmptyLikedState({
  onChangeView,
}: {
  onChangeView: (view: LibraryView) => void
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center text-center",
        "py-16 px-6 rounded-2xl border border-dashed border-border",
        "bg-card/40 text-muted-foreground"
      )}
    >
      <span className="flex items-center justify-center w-12 h-12 rounded-full bg-muted mb-4 text-muted-foreground">
        <HeartOff className="w-5 h-5" aria-hidden="true" />
      </span>
      <p className="text-lg font-medium text-foreground mb-1">
        Nenhum livro curtido ainda
      </p>
      <p className="text-sm max-w-sm text-pretty">
        Toque no coração de qualquer card nas Recomendações para salvar
        seus favoritos aqui — e ajudar a afinar o motor de sugestões.
      </p>
      <button
        type="button"
        onClick={() => onChangeView("recommendations")}
        className={cn(
          "mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-full",
          "bg-[var(--sidebar-brand)] text-white text-sm font-semibold",
          "hover:opacity-90 transition-opacity"
        )}
      >
        Ver Recomendações
        <ArrowRight className="w-4 h-4" aria-hidden="true" />
      </button>
    </div>
  )
}

function LikedBookCard({
  book,
  onToggleLike,
}: {
  book: RecommendationBook
  onToggleLike: () => void
}) {
  return (
    <article
      className={cn(
        "group flex flex-col rounded-xl overflow-hidden",
        "bg-card border border-border",
        "hover:border-[var(--sidebar-brand)]/60 hover:shadow-xl hover:shadow-black/20",
        "transition-all duration-200"
      )}
    >
      <PixelTransition
        className="bg-muted"
        aspectRatio="150%"
        gridSize={7}
        pixelColor="var(--sidebar-brand)"
        animationStepDuration={0.32}
        unstyled
        firstContent={
          <div className="relative w-full h-full">
            <Image
              src={book.cover || "/placeholder.svg"}
              alt={`Capa de ${book.title}`}
              fill
              sizes="(max-width: 640px) 50vw, 20vw"
              className="object-cover"
            />
            <LikeDot onToggleLike={onToggleLike} />
          </div>
        }
        secondContent={
          <div
            className={cn(
              "relative w-full h-full flex flex-col p-4",
              "bg-gradient-to-br from-[var(--sidebar-brand)] to-zinc-900 text-white"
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
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  onToggleLike()
                }}
                aria-label="Remover dos curtidos"
                className={cn(
                  "p-2 rounded-full bg-rose-500 text-white hover:bg-rose-600",
                  "transition-colors",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
                )}
              >
                <Heart className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
              </button>
            </div>
          </div>
        }
      />
      <div className="p-4 flex flex-col gap-1">
        <h3 className="text-sm font-medium text-foreground line-clamp-1">
          {book.title}
        </h3>
        <p className="text-xs text-muted-foreground">{book.author}</p>
        <p className="text-xs text-rose-500 mt-1 line-clamp-1 flex items-center gap-1">
          <Heart className="w-3 h-3 fill-rose-500" aria-hidden="true" />
          Curtido
        </p>
      </div>
    </article>
  )
}

function LikeDot({ onToggleLike }: { onToggleLike: () => void }) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation()
        onToggleLike()
      }}
      aria-label="Remover dos curtidos"
      aria-pressed
      className={cn(
        "absolute top-2.5 right-2.5 p-2 rounded-full shadow-md",
        "bg-rose-500 text-white hover:bg-rose-600 transition-colors",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
      )}
    >
      <Heart className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
    </button>
  )
}
