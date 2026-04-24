"use client"

import { useEffect, useState } from "react"
import { Trash2 } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import {
  CALENDAR_EVENT_CATEGORIES,
  type CalendarEvent,
  type CalendarEventCategoryId,
} from "@/types/pdf"
import { CATEGORY_ICONS } from "./planner-helpers"

/**
 * Free-form accent palette for the event pill.
 *
 * These six swatches give the user a second dimension of meaning on
 * top of the category (e.g. two "Provas" events can still look
 * distinct in the grid). We seed the modal to the category's default
 * colour so novice users never have to pick one.
 */
const EVENT_ACCENTS: readonly string[] = [
  "#ef4444",
  "#f59e0b",
  "#22c55e",
  "#06b6d4",
  "#6366f1",
  "#ec4899",
]

interface EventModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Existing event when editing; `null` when creating a new one. */
  event: CalendarEvent | null
  /** Seed date (YYYY-MM-DD) for the "new event" flow; ignored on edit. */
  defaultDate: string
  onCreate: (input: {
    title: string
    date: string
    category: CalendarEventCategoryId
    color?: string
    notes?: string
  }) => void
  onUpdate: (
    id: string,
    updates: Partial<
      Pick<CalendarEvent, "title" | "date" | "category" | "color" | "notes">
    >
  ) => void
  onDelete: (id: string) => void
}

/**
 * Create / edit modal for a calendar event.
 *
 * The modal resets its local state every time it opens: we seed
 * from `event` when editing, or from `defaultDate` + the first
 * category when creating. This prevents "stale form" bugs when the
 * same modal is re-used for different events across interactions.
 */
export function EventModal({
  open,
  onOpenChange,
  event,
  defaultDate,
  onCreate,
  onUpdate,
  onDelete,
}: EventModalProps) {
  const isEditing = event !== null

  const [title, setTitle] = useState("")
  const [date, setDate] = useState(defaultDate)
  const [category, setCategory] = useState<CalendarEventCategoryId>(
    CALENDAR_EVENT_CATEGORIES[0].id
  )
  const [color, setColor] = useState<string | undefined>(undefined)
  const [notes, setNotes] = useState("")

  useEffect(() => {
    if (!open) return
    if (event) {
      setTitle(event.title)
      setDate(event.date)
      setCategory(event.category)
      setColor(event.color)
      setNotes(event.notes ?? "")
    } else {
      setTitle("")
      setDate(defaultDate)
      setCategory(CALENDAR_EVENT_CATEGORIES[0].id)
      setColor(undefined)
      setNotes("")
    }
  }, [open, event, defaultDate])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const cleaned = title.trim()
    if (!cleaned) return
    if (isEditing && event) {
      onUpdate(event.id, {
        title: cleaned,
        date,
        category,
        color,
        notes,
      })
    } else {
      onCreate({ title: cleaned, date, category, color, notes })
    }
    onOpenChange(false)
  }

  const handleDelete = () => {
    if (!event) return
    onDelete(event.id)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Editar afazer" : "Novo afazer"}
          </DialogTitle>
          <DialogDescription>
            Dê um título, escolha uma categoria e uma cor para esta
            entrada da sua agenda.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-5 mt-2">
          {/* Title */}
          <div className="flex flex-col gap-2">
            <Label htmlFor="event-title">Título</Label>
            <Input
              id="event-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex: Prova de Cálculo"
              required
              autoFocus
            />
          </div>

          {/* Date */}
          <div className="flex flex-col gap-2">
            <Label htmlFor="event-date">Data</Label>
            <Input
              id="event-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </div>

          {/* Categories */}
          <div className="flex flex-col gap-2">
            <Label>Categoria</Label>
            <div className="grid grid-cols-3 gap-2">
              {CALENDAR_EVENT_CATEGORIES.map((cat) => {
                const Icon = CATEGORY_ICONS[cat.icon]
                const selected = cat.id === category
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategory(cat.id)}
                    aria-pressed={selected}
                    className={cn(
                      "flex items-center gap-2 px-3 py-2 rounded-lg border text-sm transition-colors",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                      selected
                        ? "bg-muted border-foreground/30 text-foreground"
                        : "border-border text-muted-foreground hover:bg-muted/50"
                    )}
                    style={{
                      outlineColor: selected ? cat.color : undefined,
                    }}
                  >
                    <Icon
                      className="w-4 h-4 shrink-0"
                      style={{ color: cat.color }}
                      aria-hidden="true"
                    />
                    <span className="truncate">{cat.label}</span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Color accent */}
          <div className="flex flex-col gap-2">
            <Label>Cor de destaque</Label>
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => setColor(undefined)}
                aria-pressed={color === undefined}
                title="Usar cor da categoria"
                className={cn(
                  "w-8 h-8 rounded-full border-2 flex items-center justify-center text-[10px] font-medium",
                  color === undefined
                    ? "border-foreground text-foreground"
                    : "border-border text-muted-foreground"
                )}
              >
                auto
              </button>
              {EVENT_ACCENTS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setColor(hex)}
                  aria-pressed={color === hex}
                  aria-label={`Cor ${hex}`}
                  className={cn(
                    "w-8 h-8 rounded-full border-2 transition-transform",
                    color === hex
                      ? "border-foreground scale-110"
                      : "border-transparent hover:scale-105"
                  )}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </div>

          {/* Notes */}
          <div className="flex flex-col gap-2">
            <Label htmlFor="event-notes">Notas (opcional)</Label>
            <Textarea
              id="event-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Detalhes adicionais, local, links..."
              rows={3}
            />
          </div>

          <DialogFooter className="flex-col-reverse sm:flex-row sm:justify-between gap-2 mt-2">
            {isEditing ? (
              <Button
                type="button"
                variant="ghost"
                onClick={handleDelete}
                className="text-destructive hover:text-destructive hover:bg-destructive/10 sm:mr-auto"
              >
                <Trash2 className="w-4 h-4 mr-2" aria-hidden="true" />
                Excluir
              </Button>
            ) : (
              <span className="hidden sm:block sm:mr-auto" />
            )}
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={!title.trim()}>
                {isEditing ? "Salvar" : "Criar afazer"}
              </Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
