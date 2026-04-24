"use client"

import { Heart, Sparkles } from "lucide-react"
import { cn } from "@/lib/utils"
import type { LibraryView } from "@/types/pdf"

type Value = Extract<LibraryView, "recommendations" | "liked">

interface RecommendationsSubNavProps {
  value: Value
  likedCount: number
  onChange: (view: LibraryView) => void
}

/**
 * Inline "segmented control" that lives inside the Recommendations /
 * Liked views. Phase-16 — lets the user flip between the engine's
 * output and the books they've personally liked without leaving the
 * screen. Pure presentational; the parent owns state.
 */
export function RecommendationsSubNav({
  value,
  likedCount,
  onChange,
}: RecommendationsSubNavProps) {
  return (
    <div
      role="tablist"
      aria-label="Recommendations vs liked"
      className={cn(
        "inline-flex items-center gap-1 p-1 rounded-full",
        "bg-muted/60 border border-border"
      )}
    >
      <Segment
        active={value === "recommendations"}
        onClick={() => onChange("recommendations")}
        icon={<Sparkles className="w-3.5 h-3.5" aria-hidden="true" />}
        label="Recomendações"
      />
      <Segment
        active={value === "liked"}
        onClick={() => onChange("liked")}
        icon={
          <Heart
            className={cn(
              "w-3.5 h-3.5",
              value === "liked" && "fill-current"
            )}
            aria-hidden="true"
          />
        }
        label={`Curtidos${likedCount > 0 ? ` · ${likedCount}` : ""}`}
      />
    </div>
  )
}

function Segment({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean
  onClick: () => void
  icon: React.ReactNode
  label: string
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full",
        "text-sm font-medium transition-colors",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        active
          ? "bg-[var(--sidebar-brand)] text-white shadow-sm"
          : "text-muted-foreground hover:text-foreground"
      )}
    >
      {icon}
      {label}
    </button>
  )
}
