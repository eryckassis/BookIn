"use client"

/**
 * InsightsMural
 *
 * The Phase-21 pivot: a drag-and-drop canvas where the reader
 * curates their own learning cards. Replaces the legacy
 * auto-generated flashcard deck entirely — the Cofre is now a
 * free-form visual workspace.
 *
 * Responsibilities
 * ----------------
 *  1. Render the category panel + the canvas in a two-column layout.
 *  2. Wire up the drag-and-drop library (`react-rnd`) so each card
 *     can be repositioned anywhere; persist `(x, y)` back to the
 *     store on drag-stop (frame-rate-safe — we only dispatch once
 *     per gesture, not on every pointer move).
 *  3. Orchestrate the Create / Edit modal + the Delete confirmation.
 *  4. Drive the real-time category filter by dimming non-matching
 *     cards instead of unmounting them — this keeps drag gestures
 *     stable and the board "feels" alive as the reader toggles
 *     filters.
 *
 * Performance notes
 * -----------------
 *  - IntersectionObserver lives inside each `InsightCard` so heavy
 *    body rendering is skipped off-screen.
 *  - We never mutate a card during drag — only on `onDragStop`.
 *  - The canvas is a plain `<div>` with `overflow: auto`; no virtual
 *    scroller is needed because cards keep their own lazy bodies.
 */

import { useCallback, useMemo, useRef, useState } from "react"
import { Rnd, type DraggableData, type RndDragEvent } from "react-rnd"
import { Plus, Sparkles } from "lucide-react"
import { cn } from "@/lib/utils"
import { BackButton } from "@/components/ui/back-button"
import { Button } from "@/components/ui/button"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import type {
  InsightCardData,
  InsightCardFont,
  InsightCategory,
} from "@/types/pdf"
import { InsightCard } from "./insight-card"
import {
  InsightCardEditor,
  type InsightCardEditorSubmit,
} from "./insight-card-editor"
import {
  InsightCategoryPanel,
  UNCATEGORISED_ID,
} from "./insight-category-panel"

interface InsightsMuralProps {
  cards: InsightCardData[]
  categories: InsightCategory[]
  activeCategoryId: string | null
  onAddCard: (input: {
    content: string
    source: string
    categoryId: string | null
    colorId: string
    font: InsightCardFont
    x: number
    y: number
  }) => string | null
  onUpdateCard: (
    id: string,
    updates: Partial<
      Pick<
        InsightCardData,
        "content" | "source" | "categoryId" | "colorId" | "font"
      >
    >
  ) => void
  onUpdateCardPosition: (id: string, x: number, y: number) => void
  onDeleteCard: (id: string) => void
  onAddCategory: (name: string) => string | null
  onDeleteCategory: (id: string) => void
  onSelectCategory: (id: string | null) => void
  onBack?: () => void
}

/** Fixed card dimensions — drag-only, no resizing per spec. */
const CARD_WIDTH = 280
const CARD_HEIGHT = 200

export function InsightsMural({
  cards,
  categories,
  activeCategoryId,
  onAddCard,
  onUpdateCard,
  onUpdateCardPosition,
  onDeleteCard,
  onAddCategory,
  onDeleteCategory,
  onSelectCategory,
  onBack,
}: InsightsMuralProps) {
  /* Modal + dialog state --------------------------------------------- */
  const [editorOpen, setEditorOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null)

  /* Canvas ref — used to compute a sensible spawn position for new
     cards (centre of the current viewport) and to serve as the Rnd
     bounds so cards can't be dragged off the scroll region. */
  const canvasRef = useRef<HTMLDivElement | null>(null)

  const editingCard = useMemo(
    () => cards.find((c) => c.id === editingId) ?? null,
    [cards, editingId]
  )

  const categoryById = useMemo(() => {
    const map = new Map<string, InsightCategory>()
    for (const cat of categories) map.set(cat.id, cat)
    return map
  }, [categories])

  /* Derive the "is this card matched by the filter?" predicate once
     per render — a card is dimmed if it doesn't match the active
     filter. We keep dimmed cards in the DOM so drag positions don't
     shift around when the user toggles filters. */
  const matches = useCallback(
    (card: InsightCardData) => {
      if (activeCategoryId == null) return true
      if (activeCategoryId === UNCATEGORISED_ID) return card.categoryId == null
      return card.categoryId === activeCategoryId
    },
    [activeCategoryId]
  )

  const openCreate = useCallback(() => {
    setEditingId(null)
    setEditorOpen(true)
  }, [])

  const openEdit = useCallback((id: string) => {
    setEditingId(id)
    setEditorOpen(true)
  }, [])

  /* Spawn new cards near the current scroll viewport centre, with a
     small random jitter so repeat "Novo Insight" clicks don't stack
     cards perfectly on top of each other. */
  const computeSpawnPosition = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return { x: 32, y: 32 }
    const { scrollLeft, scrollTop, clientWidth, clientHeight } = canvas
    const centreX = scrollLeft + clientWidth / 2 - CARD_WIDTH / 2
    const centreY = scrollTop + clientHeight / 2 - CARD_HEIGHT / 2
    const jitter = () => (Math.random() - 0.5) * 80
    return {
      x: Math.max(16, centreX + jitter()),
      y: Math.max(16, centreY + jitter()),
    }
  }, [])

  const handleEditorSubmit = useCallback(
    (values: InsightCardEditorSubmit) => {
      if (editingCard) {
        onUpdateCard(editingCard.id, values)
      } else {
        const { x, y } = computeSpawnPosition()
        onAddCard({ ...values, x, y })
      }
    },
    [editingCard, onAddCard, onUpdateCard, computeSpawnPosition]
  )

  const handleDragStop = useCallback(
    (id: string, _e: RndDragEvent, data: DraggableData) => {
      onUpdateCardPosition(id, data.x, data.y)
    },
    [onUpdateCardPosition]
  )

  /* Empty state short-circuits the whole layout so the empty CTA
     isn't buried inside an expensive scroll region. */
  if (cards.length === 0 && categories.length === 0) {
    return (
      <EmptyState
        onCreate={openCreate}
        onBack={onBack}
        editorOpen={editorOpen}
        onEditorOpenChange={setEditorOpen}
        onSubmit={handleEditorSubmit}
        onCreateCategory={onAddCategory}
      />
    )
  }

  return (
    <section
      aria-label="Mural de Insights"
      className="flex flex-col md:flex-row h-[calc(100vh-var(--main-header-h,0px))] min-h-[540px]"
      style={{ ["--main-header-h" as string]: "64px" }}
    >
      <InsightCategoryPanel
        categories={categories}
        cards={cards}
        activeCategoryId={activeCategoryId}
        onSelectCategory={onSelectCategory}
        onCreateCategory={(n) => {
          onAddCategory(n)
        }}
        onDeleteCategory={onDeleteCategory}
      />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Toolbar ------------------------------------------------- */}
        <header
          className={cn(
            "flex items-center justify-between gap-4 px-6 py-4",
            "border-b border-border bg-background/70 backdrop-blur-sm"
          )}
        >
          <div className="flex items-center gap-3">
            {onBack && <BackButton onClick={onBack} ariaLabel="Voltar" />}
            <div>
              <h1 className="text-lg font-semibold tracking-tight text-foreground">
                Mural de Insights
              </h1>
              <p className="text-xs text-muted-foreground">
                Arraste para organizar. Clique em &ldquo;Novo Insight&rdquo;
                para adicionar.
              </p>
            </div>
          </div>
          <Button onClick={openCreate} size="sm" className="gap-2">
            <Plus className="w-4 h-4" /> Novo Insight
          </Button>
        </header>

        {/* Canvas -------------------------------------------------- */}
        <div
          ref={canvasRef}
          className={cn(
            "relative flex-1 overflow-auto",
            "bg-[color:var(--background)]",
            // Subtle dot grid to give the canvas a board-like feel.
            "[background-image:radial-gradient(circle,rgba(255,255,255,0.04)_1px,transparent_1px)]",
            "[background-size:22px_22px]"
          )}
        >
          {/* Inner scroll surface — explicit size so cards can be
              dragged "off the fold" and the user can scroll to them. */}
          <div className="relative w-[3000px] h-[2000px]">
            {cards.map((card) => {
              const isDimmed = !matches(card)
              return (
                <Rnd
                  key={card.id}
                  size={{ width: CARD_WIDTH, height: CARD_HEIGHT }}
                  position={{ x: card.x, y: card.y }}
                  onDragStop={(e, d) => handleDragStop(card.id, e, d)}
                  bounds="parent"
                  enableResizing={false}
                  // Cancel drag when the user interacts with buttons
                  // inside the card, otherwise Edit/Delete clicks would
                  // also start a drag gesture.
                  cancel="button"
                  dragHandleClassName="insight-drag-handle"
                  style={{ cursor: isDimmed ? "default" : "grab" }}
                >
                  <div className="insight-drag-handle w-full h-full">
                    <InsightCard
                      card={card}
                      category={
                        card.categoryId
                          ? categoryById.get(card.categoryId) ?? null
                          : null
                      }
                      isDimmed={isDimmed}
                      onEdit={openEdit}
                      onDelete={(id) => setPendingDeleteId(id)}
                    />
                  </div>
                </Rnd>
              )
            })}

            {cards.length === 0 && (
              <CanvasEmptyHint onCreate={openCreate} />
            )}
          </div>
        </div>
      </div>

      {/* Create / edit modal ------------------------------------------ */}
      <InsightCardEditor
        open={editorOpen}
        onOpenChange={setEditorOpen}
        mode={editingCard ? "edit" : "create"}
        initial={
          editingCard
            ? {
                content: editingCard.content,
                source: editingCard.source,
                categoryId: editingCard.categoryId,
                colorId: editingCard.colorId,
                font: editingCard.font,
              }
            : undefined
        }
        categories={categories}
        onSubmit={handleEditorSubmit}
        onCreateCategory={onAddCategory}
      />

      {/* Delete confirmation ------------------------------------------ */}
      <AlertDialog
        open={pendingDeleteId !== null}
        onOpenChange={(open) => {
          if (!open) setPendingDeleteId(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Deletar este insight?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação não pode ser desfeita — o cartão será removido do
              mural permanentemente.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                if (pendingDeleteId) onDeleteCard(pendingDeleteId)
                setPendingDeleteId(null)
              }}
            >
              Deletar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  )
}

/* -------------------------------------------------------------------------- */
/*                                Empty states                                */
/* -------------------------------------------------------------------------- */

/**
 * Full-viewport empty state shown the very first time the user
 * reaches the mural. Includes the create modal so hitting the CTA
 * drops straight into creation without an intermediate step.
 */
function EmptyState({
  onBack,
  onCreate,
  editorOpen,
  onEditorOpenChange,
  onSubmit,
  onCreateCategory,
}: {
  onBack?: () => void
  onCreate: () => void
  editorOpen: boolean
  onEditorOpenChange: (open: boolean) => void
  onSubmit: (values: InsightCardEditorSubmit) => void
  onCreateCategory: (name: string) => string | null
}) {
  return (
    <section
      aria-label="Mural de Insights vazio"
      className="px-8 pt-10 pb-20 max-w-2xl mx-auto text-center"
    >
      {onBack && (
        <div className="mb-8 flex justify-start">
          <BackButton onClick={onBack} ariaLabel="Voltar para a biblioteca" />
        </div>
      )}
      <div
        aria-hidden="true"
        className={cn(
          "mx-auto mb-6 flex items-center justify-center",
          "w-16 h-16 rounded-full",
          "bg-[color:var(--sidebar-brand)]/15 text-[color:var(--sidebar-brand)]"
        )}
      >
        <Sparkles className="w-7 h-7" />
      </div>
      <h1 className="text-2xl md:text-3xl font-semibold tracking-tight text-foreground">
        Seu mural está em branco
      </h1>
      <p className="text-sm text-muted-foreground mt-3 leading-relaxed">
        Crie cartões de ideias, citações e aprendizados. Arraste-os pelo
        mural para organizar do seu jeito, personalize cores e fontes, e
        agrupe tudo em categorias.
      </p>
      <div className="flex items-center justify-center gap-3 mt-8">
        <Button onClick={onCreate} className="gap-2">
          <Plus className="w-4 h-4" /> Criar primeiro insight
        </Button>
      </div>

      <InsightCardEditor
        open={editorOpen}
        onOpenChange={onEditorOpenChange}
        mode="create"
        categories={[]}
        onSubmit={onSubmit}
        onCreateCategory={onCreateCategory}
      />
    </section>
  )
}

/**
 * Rendered when the user has categories (so the panel is present)
 * but no cards yet — small hint floating in the canvas centre.
 */
function CanvasEmptyHint({ onCreate }: { onCreate: () => void }) {
  return (
    <div
      className={cn(
        "absolute inset-0 flex items-center justify-center",
        "pointer-events-none"
      )}
    >
      <div
        className={cn(
          "pointer-events-auto flex flex-col items-center gap-3 text-center",
          "px-6 py-5 rounded-2xl border border-dashed border-border",
          "bg-background/70 backdrop-blur-sm"
        )}
      >
        <Sparkles className="w-6 h-6 text-[color:var(--sidebar-brand)]" />
        <p className="text-sm text-muted-foreground max-w-xs">
          Nenhum cartão ainda. Use o botão acima para criar seu primeiro
          insight.
        </p>
        <Button onClick={onCreate} size="sm" className="gap-2">
          <Plus className="w-4 h-4" /> Novo Insight
        </Button>
      </div>
    </div>
  )
}
