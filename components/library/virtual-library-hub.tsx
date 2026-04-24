"use client"

import { ArrowRight, BookOpen, ShoppingBag } from "lucide-react"
import { cn } from "@/lib/utils"
import type { LibraryView } from "@/types/pdf"
import { LibraryToggle, type LibraryHubTab } from "./library-toggle"
import { AntigravityBackground } from "./antigravity-background"

interface VirtualLibraryHubProps {
  tab: LibraryHubTab
  onTabChange: (tab: LibraryHubTab) => void
  onSelectView: (view: LibraryView) => void
}

/**
 * VirtualLibraryHub
 *
 * The Phase-14 landing screen for the Biblioteca Virtual. Inspired by the
 * OSMO pricing page references (two oversized side-by-side cards with
 * distinct color "temperatures"), adapted for our book-discovery domain.
 *
 * Layout (left → right):
 *  1. "Gratuitos"   — light card, purple CTA. Routes to FreeBooksView.
 *  2. "Lojas"       — purple card, dark CTA. Routes to PaidBooksView.
 *
 * When the toggle flips to "Recomendações para Você", the parent swaps
 * the entire screen out for the RecommendedBooksView — this component
 * only renders the Hub layout itself.
 */
export function VirtualLibraryHub({
  tab,
  onTabChange,
  onSelectView,
}: VirtualLibraryHubProps) {
  return (
    <div className="relative isolate overflow-hidden">
      {/*
        Phase-19 — Antigravity 3D ambient layer.

        We mount it as an absolutely positioned sibling of the content
        grid. `z-0 + pointer-events-none` keeps the book cards both
        *above* the canvas (so they read clearly) and *clickable*
        (particles never swallow pointer events). The canvas' own
        gradient fallback kicks in on `prefers-reduced-motion`.
      */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        <AntigravityBackground
          count={220}
          color="#9b6bff"
          particleSize={1.4}
          rotationSpeed={0.08}
          autoAnimate
        />
      </div>

      {/* Actual hub content — `relative z-10` so it sits above the
          canvas in every stacking context. */}
      <div className="relative z-10 px-8 pt-8 pb-16 max-w-[1400px] mx-auto">
      {/* Toggle */}
      <div className="flex justify-center mb-6">
        <LibraryToggle value={tab} onChange={onTabChange} />
      </div>

      {/* Title block */}
      <div className="text-center mb-12 space-y-3">
        <h1 className="text-5xl md:text-6xl font-light tracking-tight text-balance">
          Sua Biblioteca Virtual
        </h1>
        <p className="text-sm text-muted-foreground max-w-md mx-auto text-pretty">
          Escolha por onde começar sua jornada literária.
        </p>
      </div>

      {/* Two-card grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-5xl mx-auto">
        {/* FREE BOOKS — neutral light card */}
        <FreeCard onClick={() => onSelectView("free")} />

        {/* PAID BOOKSTORES — purple hero card */}
        <PaidCard onClick={() => onSelectView("paid")} />
      </div>

      {/* Footer meta */}
      <div className="flex items-center justify-center mt-10">
        <button
          type="button"
          onClick={() => onTabChange("recommendations")}
          className={cn(
            "px-5 py-2 rounded-md text-sm font-medium",
            "bg-background border border-border text-foreground",
            "hover:bg-muted transition-colors"
          )}
        >
          View full recommendations
        </button>
      </div>
      </div>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/*                                Sub cards                                   */
/* -------------------------------------------------------------------------- */

function FreeCard({ onClick }: { onClick: () => void }) {
  return (
    <article
      className={cn(
        "relative flex flex-col rounded-2xl p-8 md:p-10",
        "bg-white text-zinc-900",
        "shadow-xl shadow-black/20 border border-black/5",
        "min-h-[460px]"
      )}
    >
      {/* Tiny tag */}
      <span
        className={cn(
          "inline-flex self-start items-center gap-1 px-2 py-1 rounded",
          "bg-zinc-900 text-[11px] font-mono tracking-[0.15em] uppercase text-white"
        )}
      >
        Open Access
      </span>

      {/* Title block */}
      <div className="mt-10">
        <h2 className="text-5xl md:text-6xl font-light tracking-tight leading-none">
          Gratuitos
        </h2>
        <div className="mt-4 flex items-baseline gap-2">
          <span className="text-3xl font-light">€0</span>
          <span className="text-[11px] font-mono tracking-[0.15em] uppercase text-zinc-500">
            sempre · para sempre
          </span>
        </div>
      </div>

      <div className="mt-6 border-t border-black/10 pt-6">
        <p className="text-sm leading-relaxed text-zinc-700 text-pretty">
          Milhares de clássicos em domínio público, livros acadêmicos e
          audiobooks voluntários. Tudo legal, tudo grátis.
        </p>
      </div>

      {/* Primary CTA */}
      <button
        type="button"
        onClick={onClick}
        className={cn(
          "mt-8 w-full inline-flex items-center justify-center gap-2",
          "px-6 py-3.5 rounded-lg bg-[var(--sidebar-brand)] text-white",
          "text-sm font-semibold hover:opacity-90 transition-opacity",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        )}
      >
        Acessar Livros Gratuitos
        <ArrowRight className="w-4 h-4" aria-hidden="true" />
      </button>

      {/* Benefits */}
      <div className="mt-8">
        <h3 className="text-sm font-medium text-zinc-900 mb-3">Benefits:</h3>
        <ul className="flex flex-col gap-3">
          <li className="flex items-center gap-3 text-sm text-zinc-700">
            <span
              className={cn(
                "px-2 py-0.5 rounded text-[11px] font-mono font-bold",
                "bg-[var(--sidebar-brand)]/15 text-[var(--sidebar-brand)]"
              )}
            >
              6+
            </span>
            Fontes curadas, sempre crescendo
          </li>
        </ul>
      </div>

      <button
        type="button"
        onClick={onClick}
        className="mt-6 self-start text-sm underline text-zinc-900 hover:text-zinc-600 transition-colors"
      >
        View all benefits
      </button>

      <BookOpen
        className="absolute top-6 right-6 w-6 h-6 text-zinc-300"
        aria-hidden="true"
      />
    </article>
  )
}

function PaidCard({ onClick }: { onClick: () => void }) {
  return (
    <article
      className={cn(
        "relative flex flex-col rounded-2xl p-8 md:p-10",
        "bg-[var(--sidebar-brand)] text-white",
        "shadow-xl shadow-black/30",
        "min-h-[460px]"
      )}
    >
      {/* Handwritten accent top-right */}
      <p
        className="absolute top-6 right-8 font-handwritten text-2xl leading-tight text-white/90 text-right"
        aria-hidden="true"
      >
        Own Forever,
        <br /> Your Shelf.
      </p>

      {/* Tiny tag */}
      <span
        className={cn(
          "inline-flex self-start items-center gap-1 px-2 py-1 rounded",
          "bg-black/80 text-[11px] font-mono tracking-[0.15em] uppercase text-white"
        )}
      >
        Official Stores
      </span>

      {/* Title block */}
      <div className="mt-10">
        <h2 className="text-5xl md:text-6xl font-light tracking-tight leading-none">
          Lojas
        </h2>
        <div className="mt-4 flex items-baseline gap-2">
          <span className="text-3xl font-light">€ Free</span>
          <span className="text-[11px] font-mono tracking-[0.15em] uppercase text-white/70">
            browse · redirect
          </span>
        </div>
      </div>

      {/* Bonus badge */}
      <div className="mt-4 inline-flex items-center gap-1.5 self-start">
        <span
          className={cn(
            "px-2 py-1 rounded text-[11px] font-mono tracking-[0.15em] uppercase",
            "bg-lime-300 text-zinc-900 font-bold"
          )}
        >
          Bonus:
        </span>
        <span
          className={cn(
            "px-2 py-1 rounded text-[11px] font-mono tracking-[0.15em] uppercase",
            "bg-lime-300 text-zinc-900 font-bold inline-flex items-center gap-1"
          )}
        >
          Coleções Oficiais
          <span
            className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-zinc-900 text-lime-300 text-[9px]"
            aria-hidden="true"
          >
            ?
          </span>
        </span>
      </div>

      <div className="mt-6 border-t border-white/20 pt-6">
        <p className="text-sm leading-relaxed text-white/90 text-pretty">
          Acesse lojas oficiais para comprar ebooks, capas duras e audiobooks.
          Suporte aos autores garantido.
        </p>
      </div>

      {/* Primary CTA */}
      <button
        type="button"
        onClick={onClick}
        className={cn(
          "mt-8 w-full inline-flex items-center justify-center gap-2",
          "px-6 py-3.5 rounded-lg bg-zinc-900 text-white",
          "text-sm font-semibold hover:bg-zinc-800 transition-colors",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--sidebar-brand)]"
        )}
      >
        Acessar Lojas de Livros
        <ArrowRight className="w-4 h-4" aria-hidden="true" />
      </button>

      {/* Benefits */}
      <div className="mt-8">
        <h3 className="text-sm font-medium text-white mb-3">Benefits:</h3>
        <ul className="flex flex-col gap-3">
          <li className="flex items-center gap-3 text-sm text-white/90">
            <span
              className={cn(
                "px-2 py-0.5 rounded text-[11px] font-mono font-bold",
                "bg-black/40 text-white"
              )}
            >
              6+
            </span>
            Lojas internacionais integradas
          </li>
        </ul>
      </div>

      <button
        type="button"
        onClick={onClick}
        className="mt-6 self-start text-sm underline text-white hover:text-white/80 transition-colors"
      >
        View all benefits
      </button>

      <ShoppingBag
        className="absolute bottom-6 right-6 w-6 h-6 text-white/30"
        aria-hidden="true"
      />
    </article>
  )
}
