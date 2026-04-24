"use client"

import { ArrowLeft, ExternalLink } from "lucide-react"
import Image from "next/image"
import { cn } from "@/lib/utils"

interface PaidSource {
  id: string
  name: string
  description: string
  url: string
  tag: string
  thumbnail: string
}

/**
 * Mock catalogue of official bookstores / retailers. Ordered roughly by
 * global reach. All thumbnails use placeholder.svg so rendering is fully
 * offline.
 */
const PAID_SOURCES: PaidSource[] = [
  {
    id: "amazon",
    name: "Amazon Kindle",
    description:
      "Maior catálogo mundial de ebooks, com Kindle Unlimited e leitura em todos os dispositivos.",
    url: "https://www.amazon.com/kindle-dbs/storefront",
    tag: "Ebooks",
    thumbnail: "/placeholder.svg?height=200&width=360",
  },
  {
    id: "kobo",
    name: "Rakuten Kobo",
    description:
      "Alternativa DRM-friendly ao Kindle, com suporte excepcional a ePub e integração audiobook.",
    url: "https://www.kobo.com",
    tag: "Ebooks + Audio",
    thumbnail: "/placeholder.svg?height=200&width=360",
  },
  {
    id: "barnesnoble",
    name: "Barnes & Noble",
    description:
      "Livraria americana tradicional com edições especiais, capas duras e clubes de leitura.",
    url: "https://www.barnesandnoble.com",
    tag: "Capa Dura",
    thumbnail: "/placeholder.svg?height=200&width=360",
  },
  {
    id: "applebooks",
    name: "Apple Books",
    description:
      "Integração nativa com iPhone / iPad. Sample chapters gratuitos e narração Apple.",
    url: "https://www.apple.com/apple-books",
    tag: "iOS / macOS",
    thumbnail: "/placeholder.svg?height=200&width=360",
  },
  {
    id: "googleplay",
    name: "Google Play Books",
    description:
      "Livros e quadrinhos sincronizados entre Android, web e qualquer leitor com cadastro Google.",
    url: "https://play.google.com/store/books",
    tag: "Android",
    thumbnail: "/placeholder.svg?height=200&width=360",
  },
  {
    id: "waterstones",
    name: "Waterstones",
    description:
      "Cadeia britânica icônica com curadoria artesanal, lançamentos e edições assinadas.",
    url: "https://www.waterstones.com",
    tag: "UK Exclusivos",
    thumbnail: "/placeholder.svg?height=200&width=360",
  },
]

interface PaidBooksViewProps {
  onBack: () => void
}

export function PaidBooksView({ onBack }: PaidBooksViewProps) {
  return (
    <div className="px-8 pt-8 pb-16">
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
          Lojas de Livros
        </h1>
        <sup className="text-base text-muted-foreground">
          {PAID_SOURCES.length}
        </sup>
      </div>

      <section
        className={cn(
          "grid gap-5",
          "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
        )}
      >
        {PAID_SOURCES.map((source) => (
          <StoreCard key={source.id} source={source} />
        ))}
      </section>
    </div>
  )
}

function StoreCard({ source }: { source: PaidSource }) {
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
          alt={`${source.name} store cover`}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
          className="object-cover group-hover:scale-105 transition-transform duration-300"
        />
        <span
          className={cn(
            "absolute top-3 left-3 px-2 py-1 rounded text-[11px] font-mono",
            "tracking-[0.15em] uppercase bg-[var(--sidebar-brand)] text-white"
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
