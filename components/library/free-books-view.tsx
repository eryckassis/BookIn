"use client"

import { ArrowLeft, ExternalLink } from "lucide-react"
import Image from "next/image"
import { cn } from "@/lib/utils"

/**
 * Mock catalogue of legal, free book repositories.
 *
 * All fields are intentionally static so the screen renders without any
 * async fetch — it's a referral page, not a feed. Thumbnails reuse
 * placeholder.svg so we don't lean on external services.
 */
interface FreeSource {
  id: string
  name: string
  description: string
  url: string
  tag: string
  thumbnail: string
}

const FREE_SOURCES: FreeSource[] = [
  {
    id: "gutenberg",
    name: "Project Gutenberg",
    description:
      "Mais de 70.000 clássicos em domínio público. A biblioteca digital mais antiga do mundo.",
    url: "https://www.gutenberg.org",
    tag: "Clássicos",
    thumbnail: "/placeholder.svg?height=200&width=360",
  },
  {
    id: "openlibrary",
    name: "Open Library",
    description:
      "Catálogo colaborativo com milhões de títulos e acesso a empréstimos digitais.",
    url: "https://openlibrary.org",
    tag: "Empréstimos",
    thumbnail: "/placeholder.svg?height=200&width=360",
  },
  {
    id: "dominiopublico",
    name: "Domínio Público",
    description:
      "Portal oficial do MEC com literatura, documentos e obras em português.",
    url: "http://www.dominiopublico.gov.br",
    tag: "Português",
    thumbnail: "/placeholder.svg?height=200&width=360",
  },
  {
    id: "standardebooks",
    name: "Standard Ebooks",
    description:
      "Clássicos em domínio público tipograficamente impecáveis, prontos para liseuses.",
    url: "https://standardebooks.org",
    tag: "Tipografia",
    thumbnail: "/placeholder.svg?height=200&width=360",
  },
  {
    id: "librivox",
    name: "LibriVox",
    description:
      "Audiobooks gratuitos gravados por voluntários, todos em domínio público.",
    url: "https://librivox.org",
    tag: "Audiobooks",
    thumbnail: "/placeholder.svg?height=200&width=360",
  },
  {
    id: "wikibooks",
    name: "Wikibooks",
    description:
      "Livros didáticos colaborativos com licenças abertas para estudantes e professores.",
    url: "https://wikibooks.org",
    tag: "Educacional",
    thumbnail: "/placeholder.svg?height=200&width=360",
  },
]

interface FreeBooksViewProps {
  onBack: () => void
}

export function FreeBooksView({ onBack }: FreeBooksViewProps) {
  return (
    <div className="px-8 pt-8 pb-16">
      {/* Header */}
      <div className="flex items-baseline gap-3 mb-8">
        <button
          type="button"
          onClick={onBack}
          className={cn(
            "mr-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full",
            "text-xs font-medium text-muted-foreground",
            "bg-muted hover:bg-sidebar-hover hover:text-foreground transition-colors"
          )}
          aria-label="Voltar para a Biblioteca Virtual"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          Voltar
        </button>
        <h1 className="text-4xl md:text-5xl font-light tracking-tight">
          Livros Gratuitos
        </h1>
        <sup className="text-base text-muted-foreground">
          {FREE_SOURCES.length}
        </sup>
      </div>

      {/* Grid */}
      <section
        className={cn(
          "grid gap-5",
          "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
        )}
      >
        {FREE_SOURCES.map((source) => (
          <SourceCard key={source.id} source={source} />
        ))}
      </section>
    </div>
  )
}

function SourceCard({ source }: { source: FreeSource }) {
  return (
    <a
      href={source.url}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        "group relative flex flex-col rounded-2xl overflow-hidden",
        "bg-card border border-border",
        "hover:border-[var(--sidebar-brand)]/60 hover:shadow-xl hover:shadow-black/20",
        "transition-all duration-200"
      )}
    >
      <div className="relative aspect-[16/10] bg-muted overflow-hidden">
        <Image
          src={source.thumbnail || "/placeholder.svg"}
          alt={`${source.name} cover`}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
          className="object-cover group-hover:scale-105 transition-transform duration-300"
        />
        <span
          className={cn(
            "absolute top-3 left-3 px-2 py-1 rounded text-[11px] font-mono",
            "tracking-[0.15em] uppercase bg-black/70 text-white"
          )}
        >
          {source.tag}
        </span>
        <span
          className={cn(
            "absolute top-3 right-3 p-1.5 rounded-full",
            "bg-black/70 text-white opacity-0 group-hover:opacity-100",
            "transition-opacity"
          )}
          aria-hidden="true"
        >
          <ExternalLink className="w-3.5 h-3.5" />
        </span>
      </div>
      <div className="p-5 flex flex-col gap-2">
        <h3 className="text-lg font-medium text-foreground">{source.name}</h3>
        <p className="text-sm text-muted-foreground leading-relaxed line-clamp-3">
          {source.description}
        </p>
      </div>
    </a>
  )
}
