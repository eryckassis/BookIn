"use client"

/**
 * InsightCardEditor
 *
 * The "Novo Insight" / "Editar Insight" modal. Single component
 * handles both flows via the `mode` prop — re-using a dialog is
 * cheaper than maintaining two nearly-identical ones, and users
 * navigate between create and edit so often in practice that the
 * shared layout lowers cognitive load.
 *
 * Shape of the form:
 *  - Content    (required) — the note body
 *  - Source     (optional) — free-form provenance string
 *  - Category   (optional) — select one OR inline-create a new one
 *  - Colour     (swatch picker, 6 pastel options)
 *  - Font       (Sans / Serif / Mono segmented control)
 */

import { useEffect, useMemo, useState } from "react"
import { Check, Plus } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import {
  INSIGHT_CARD_COLORS,
  type InsightCardData,
  type InsightCardFont,
  type InsightCategory,
} from "@/types/pdf"

export interface InsightCardEditorSubmit {
  content: string
  source: string
  categoryId: string | null
  colorId: string
  font: InsightCardFont
}

interface InsightCardEditorProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  mode: "create" | "edit"
  /** Pre-filled values for edit mode. */
  initial?: Pick<
    InsightCardData,
    "content" | "source" | "categoryId" | "colorId" | "font"
  >
  categories: InsightCategory[]
  onSubmit: (values: InsightCardEditorSubmit) => void
  /** Create a category inline; return the id of the new / existing bucket. */
  onCreateCategory: (name: string) => string | null
}

const FONT_OPTIONS: { id: InsightCardFont; label: string; className: string }[] =
  [
    { id: "sans", label: "Sans", className: "font-sans" },
    { id: "serif", label: "Serif", className: "font-serif" },
    { id: "mono", label: "Mono", className: "font-mono" },
  ]

export function InsightCardEditor({
  open,
  onOpenChange,
  mode,
  initial,
  categories,
  onSubmit,
  onCreateCategory,
}: InsightCardEditorProps) {
  const [content, setContent] = useState("")
  const [source, setSource] = useState("")
  const [categoryId, setCategoryId] = useState<string | null>(null)
  const [colorId, setColorId] = useState<string>("slate")
  const [font, setFont] = useState<InsightCardFont>("sans")
  const [newCategoryName, setNewCategoryName] = useState("")
  const [isAddingCategory, setIsAddingCategory] = useState(false)

  /* Hydrate the form whenever the dialog opens — so opening the
     modal a second time for a different card doesn't leak stale
     state from the previous session. */
  useEffect(() => {
    if (!open) return
    setContent(initial?.content ?? "")
    setSource(initial?.source ?? "")
    setCategoryId(initial?.categoryId ?? null)
    setColorId(initial?.colorId ?? "slate")
    setFont(initial?.font ?? "sans")
    setNewCategoryName("")
    setIsAddingCategory(false)
  }, [open, initial])

  const canSubmit = content.trim().length > 0

  const handleSubmit = () => {
    if (!canSubmit) return
    onSubmit({
      content: content.trim(),
      source: source.trim(),
      categoryId,
      colorId,
      font,
    })
    onOpenChange(false)
  }

  const handleCreateCategory = () => {
    const id = onCreateCategory(newCategoryName)
    if (id) {
      setCategoryId(id)
      setNewCategoryName("")
      setIsAddingCategory(false)
    }
  }

  /* A stable title/description pair — cheaper than branching inline. */
  const titleCopy = useMemo(
    () =>
      mode === "create"
        ? { title: "Novo Insight", desc: "Crie um novo cartão para o mural." }
        : {
            title: "Editar Insight",
            desc: "Atualize o conteúdo, categoria ou estilo do cartão.",
          },
    [mode]
  )

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{titleCopy.title}</DialogTitle>
          <DialogDescription>{titleCopy.desc}</DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-5 mt-2">
          {/* Content --------------------------------------------------- */}
          <div className="flex flex-col gap-2">
            <Label htmlFor="insight-content">Conteúdo</Label>
            <Textarea
              id="insight-content"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="O que você quer lembrar?"
              rows={4}
              className={cn(
                font === "serif" && "font-serif",
                font === "mono" && "font-mono"
              )}
            />
          </div>

          {/* Source ---------------------------------------------------- */}
          <div className="flex flex-col gap-2">
            <Label htmlFor="insight-source">Fonte</Label>
            <Input
              id="insight-source"
              value={source}
              onChange={(e) => setSource(e.target.value)}
              placeholder="Ex: Livro: Hábitos Atômicos — p. 42"
            />
          </div>

          {/* Category -------------------------------------------------- */}
          <div className="flex flex-col gap-2">
            <Label>Categoria</Label>
            <div className="flex flex-wrap gap-2">
              <CategoryPill
                label="Sem categoria"
                isActive={categoryId === null}
                onClick={() => setCategoryId(null)}
              />
              {categories.map((cat) => (
                <CategoryPill
                  key={cat.id}
                  label={cat.name}
                  isActive={categoryId === cat.id}
                  onClick={() => setCategoryId(cat.id)}
                />
              ))}
              {!isAddingCategory && (
                <button
                  type="button"
                  onClick={() => setIsAddingCategory(true)}
                  className={cn(
                    "inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs",
                    "border border-dashed border-border text-muted-foreground",
                    "hover:bg-muted transition-colors"
                  )}
                >
                  <Plus className="w-3 h-3" /> Nova
                </button>
              )}
            </div>
            {isAddingCategory && (
              <div className="flex items-center gap-2 mt-1">
                <Input
                  autoFocus
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault()
                      handleCreateCategory()
                    } else if (e.key === "Escape") {
                      setIsAddingCategory(false)
                      setNewCategoryName("")
                    }
                  }}
                  placeholder="Nome da categoria"
                  className="h-8"
                />
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={handleCreateCategory}
                  disabled={!newCategoryName.trim()}
                >
                  Criar
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setIsAddingCategory(false)
                    setNewCategoryName("")
                  }}
                >
                  Cancelar
                </Button>
              </div>
            )}
          </div>

          {/* Colour + Font --------------------------------------------- */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="flex flex-col gap-2">
              <Label>Cor</Label>
              <div className="flex flex-wrap gap-2">
                {INSIGHT_CARD_COLORS.map((c) => {
                  const selected = colorId === c.id
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setColorId(c.id)}
                      aria-pressed={selected}
                      aria-label={c.label}
                      title={c.label}
                      className={cn(
                        "relative w-9 h-9 rounded-full border-2 transition-transform",
                        selected
                          ? "border-foreground scale-110"
                          : "border-white/10 hover:scale-105"
                      )}
                      style={{ backgroundColor: c.bg }}
                    >
                      {selected && (
                        <Check
                          className="w-4 h-4 absolute inset-0 m-auto"
                          style={{ color: c.fg }}
                        />
                      )}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <Label>Fonte</Label>
              <div className="inline-flex rounded-md border border-border p-1 gap-1 w-fit">
                {FONT_OPTIONS.map((opt) => {
                  const selected = font === opt.id
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setFont(opt.id)}
                      aria-pressed={selected}
                      className={cn(
                        "px-3 py-1 rounded text-sm transition-colors",
                        opt.className,
                        selected
                          ? "bg-foreground text-background"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {opt.label}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        </div>

        <DialogFooter className="mt-4">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={handleSubmit} disabled={!canSubmit}>
            {mode === "create" ? "Criar insight" : "Salvar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function CategoryPill({
  label,
  isActive,
  onClick,
}: {
  label: string
  isActive: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "px-3 py-1 rounded-full text-xs transition-colors",
        isActive
          ? "bg-foreground text-background"
          : "bg-muted text-muted-foreground hover:bg-muted/80"
      )}
    >
      {label}
    </button>
  )
}
