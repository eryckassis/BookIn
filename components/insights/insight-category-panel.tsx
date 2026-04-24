"use client"

/**
 * InsightCategoryPanel
 *
 * Left-side dock on the Mural. Holds three concerns:
 *  1. Render the category list (plus an "All" / "Uncategorised" pair).
 *  2. Drive the live filter — clicking a row updates the active
 *     category in the store, which dims non-matching cards.
 *  3. Allow the user to inline-create and delete categories.
 *
 * Counts are computed here (O(n) over the cards array) so the
 * consumer doesn't have to pre-aggregate — the mural keeps a single
 * flat array as its source of truth.
 */

import { useMemo, useState } from "react"
import { Plus, Trash2, Hash, Layers, Inbox } from "lucide-react"
import { cn } from "@/lib/utils"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import type { InsightCardData, InsightCategory } from "@/types/pdf"

interface InsightCategoryPanelProps {
  categories: InsightCategory[]
  cards: InsightCardData[]
  activeCategoryId: string | null
  /**
   * null         → "All"
   * "__none__"   → "Uncategorised"
   * <id>         → specific category
   */
  onSelectCategory: (id: string | null) => void
  onCreateCategory: (name: string) => void
  onDeleteCategory: (id: string) => void
}

/** Sentinel id used by the "Uncategorised" row. */
const UNCATEGORISED_ID = "__none__"

export function InsightCategoryPanel({
  categories,
  cards,
  activeCategoryId,
  onSelectCategory,
  onCreateCategory,
  onDeleteCategory,
}: InsightCategoryPanelProps) {
  const [draft, setDraft] = useState("")

  /* Per-category counts + an "uncategorised" bucket, computed in one
     pass so the panel stays cheap even on very large boards. */
  const counts = useMemo(() => {
    const map = new Map<string, number>()
    let uncategorised = 0
    for (const card of cards) {
      if (card.categoryId == null) {
        uncategorised += 1
      } else {
        map.set(card.categoryId, (map.get(card.categoryId) ?? 0) + 1)
      }
    }
    return { byId: map, uncategorised, total: cards.length }
  }, [cards])

  const handleCreate = () => {
    const name = draft.trim()
    if (!name) return
    onCreateCategory(name)
    setDraft("")
  }

  return (
    <aside
      aria-label="Categorias do mural"
      className={cn(
        "hidden md:flex flex-col gap-4 w-60 shrink-0",
        "border-r border-border bg-background/50 backdrop-blur-sm",
        "px-4 py-6"
      )}
    >
      <div>
        <h2 className="text-xs uppercase tracking-widest text-muted-foreground">
          Categorias
        </h2>
        <p className="text-xs text-muted-foreground/80 mt-1">
          Clique para filtrar o mural.
        </p>
      </div>

      <div className="flex flex-col gap-1">
        <CategoryRow
          label="Todos"
          icon={<Layers className="w-3.5 h-3.5" />}
          count={counts.total}
          isActive={activeCategoryId === null}
          onClick={() => onSelectCategory(null)}
        />
        <CategoryRow
          label="Sem categoria"
          icon={<Inbox className="w-3.5 h-3.5" />}
          count={counts.uncategorised}
          isActive={activeCategoryId === UNCATEGORISED_ID}
          onClick={() => onSelectCategory(UNCATEGORISED_ID)}
        />
      </div>

      <div className="h-px bg-border/60" />

      <div className="flex flex-col gap-1 flex-1 min-h-0 overflow-y-auto">
        {categories.length === 0 && (
          <p className="text-xs text-muted-foreground/70 italic px-2 py-3">
            Nenhuma categoria criada ainda.
          </p>
        )}
        {categories.map((cat) => (
          <CategoryRow
            key={cat.id}
            label={cat.name}
            icon={
              <Hash
                className="w-3.5 h-3.5"
                style={{ color: cat.color ?? undefined }}
              />
            }
            count={counts.byId.get(cat.id) ?? 0}
            isActive={activeCategoryId === cat.id}
            onClick={() => onSelectCategory(cat.id)}
            onDelete={() => onDeleteCategory(cat.id)}
          />
        ))}
      </div>

      {/* Inline create -------------------------------------------------- */}
      <div className="flex flex-col gap-2 pt-2 border-t border-border/60">
        <label
          htmlFor="new-category"
          className="text-xs uppercase tracking-widest text-muted-foreground"
        >
          Nova categoria
        </label>
        <div className="flex gap-2">
          <Input
            id="new-category"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault()
                handleCreate()
              }
            }}
            placeholder="Ex: Psicologia"
            className="h-8 text-sm"
          />
          <Button
            size="sm"
            variant="secondary"
            onClick={handleCreate}
            disabled={!draft.trim()}
            aria-label="Criar categoria"
          >
            <Plus className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </aside>
  )
}

/* -------------------------------------------------------------------------- */
/*                                   Row                                      */
/* -------------------------------------------------------------------------- */

function CategoryRow({
  label,
  icon,
  count,
  isActive,
  onClick,
  onDelete,
}: {
  label: string
  icon: React.ReactNode
  count: number
  isActive: boolean
  onClick: () => void
  onDelete?: () => void
}) {
  return (
    <div
      className={cn(
        "group flex items-center gap-1 rounded-md",
        isActive
          ? "bg-foreground/10 text-foreground"
          : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
      )}
    >
      <button
        type="button"
        onClick={onClick}
        className="flex-1 flex items-center gap-2 px-2 py-1.5 text-left text-sm"
      >
        <span className="shrink-0 opacity-80">{icon}</span>
        <span className="flex-1 truncate">{label}</span>
        <span className="text-xs opacity-60 tabular-nums">{count}</span>
      </button>
      {onDelete && (
        <button
          type="button"
          onClick={onDelete}
          className={cn(
            "p-1.5 rounded-md opacity-0 group-hover:opacity-100 focus:opacity-100",
            "text-muted-foreground hover:text-destructive hover:bg-destructive/10",
            "transition-opacity"
          )}
          aria-label={`Deletar categoria ${label}`}
          title="Deletar categoria"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  )
}

export { UNCATEGORISED_ID }
