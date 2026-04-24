"use client"

import { useMemo, useState } from "react"
import { format } from "date-fns"
import { ptBR } from "date-fns/locale"
import { Check, MoreHorizontal, Plus, Pencil, Trash2 } from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import {
  getRoutineColor,
  type DailyRoutineItem,
  type RoutineColorId,
} from "@/types/pdf"
import { toDateKey } from "./planner-helpers"
import { RoutineItemModal } from "./routine-item-modal"

interface RoutineTrackerProps {
  items: DailyRoutineItem[]
  /** `dateKey → itemId[]` — completions by day. */
  completions: Record<string, string[]>
  onAdd: (input: { name: string; colorId: RoutineColorId }) => void
  onUpdate: (
    id: string,
    updates: Partial<Pick<DailyRoutineItem, "name" | "colorId">>
  ) => void
  onDelete: (id: string) => void
  onToggleComplete: (dateKey: string, itemId: string) => void
}

/**
 * Circular progress ring. Plain SVG — no dependency, no hydration
 * mismatch. The stroke fills counter-clockwise from the top so the
 * visual reads like a completion dial.
 */
function ProgressRing({
  value,
  size = 72,
  stroke = 8,
}: {
  value: number
  size?: number
  stroke?: number
}) {
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (value / 100) * circumference
  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label={`${Math.round(value)}% concluído`}
      className="-rotate-90"
    >
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke="currentColor"
        strokeWidth={stroke}
        className="text-border"
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke="currentColor"
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        className="text-foreground transition-[stroke-dashoffset] duration-500 ease-out"
      />
    </svg>
  )
}

/**
 * RoutineTracker
 *
 * Checklist of daily habits centred on "today". Items are the
 * user's habit catalogue; completion is tracked per-day in a
 * separate map on the store. Gamification: the header ring shows
 * the day's completion percentage.
 */
export function RoutineTracker({
  items,
  completions,
  onAdd,
  onUpdate,
  onDelete,
  onToggleComplete,
}: RoutineTrackerProps) {
  const [modalOpen, setModalOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<DailyRoutineItem | null>(null)

  // `new Date()` is stable for the life of the page; good enough
  // for a local mock that doesn't survive a reload anyway.
  const today = useMemo(() => new Date(), [])
  const todayKey = toDateKey(today)
  const completedIds = completions[todayKey] ?? []
  const completedSet = useMemo(() => new Set(completedIds), [completedIds])

  const total = items.length
  const done = items.filter((it) => completedSet.has(it.id)).length
  const pct = total === 0 ? 0 : Math.round((done / total) * 100)

  const openCreate = () => {
    setEditingItem(null)
    setModalOpen(true)
  }

  const openEdit = (item: DailyRoutineItem) => {
    setEditingItem(item)
    setModalOpen(true)
  }

  return (
    <section className="w-full rounded-2xl border border-border bg-card/40 p-5 flex flex-col gap-5">
      {/* Header — progress + add */}
      <header className="flex items-center gap-4">
        <div className="relative w-[72px] h-[72px] shrink-0">
          <ProgressRing value={pct} />
          <span className="absolute inset-0 flex items-center justify-center text-sm font-semibold">
            {pct}%
          </span>
        </div>
        <div className="flex-1 min-w-0">
          <h2 className="text-lg font-semibold capitalize">
            {format(today, "EEEE", { locale: ptBR })}
          </h2>
          <p className="text-xs text-muted-foreground">
            {total === 0
              ? "Nenhum hábito cadastrado — comece adicionando um."
              : `${done}/${total} concluídos`}
          </p>
        </div>
        <Button type="button" size="sm" onClick={openCreate}>
          <Plus className="w-4 h-4 mr-1" aria-hidden="true" />
          Hábito
        </Button>
      </header>

      {/* Checklist */}
      {items.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 py-10 text-center">
          <p className="text-sm text-muted-foreground max-w-xs">
            Crie hábitos como "Ler 20 páginas", "Beber água" ou
            "Exercício". Eles aparecem aqui todos os dias para você
            marcar conforme completa.
          </p>
          <Button type="button" variant="outline" size="sm" onClick={openCreate}>
            <Plus className="w-4 h-4 mr-1" aria-hidden="true" />
            Adicionar hábito
          </Button>
        </div>
      ) : (
        <ul className="flex flex-col gap-2">
          {items.map((item) => {
            const isDone = completedSet.has(item.id)
            const hex = getRoutineColor(item.colorId)
            return (
              <li key={item.id}>
                <div
                  className={cn(
                    "group flex items-center gap-3 px-3 py-2.5 rounded-lg",
                    "border border-border/60 bg-background/40 hover:bg-muted/40",
                    "transition-colors",
                    isDone && "opacity-60"
                  )}
                >
                  {/* Circular checkbox */}
                  <button
                    type="button"
                    onClick={() => onToggleComplete(todayKey, item.id)}
                    aria-pressed={isDone}
                    aria-label={
                      isDone
                        ? `Desmarcar ${item.name}`
                        : `Marcar ${item.name} como concluído`
                    }
                    className={cn(
                      "w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0",
                      "transition-all duration-200",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    )}
                    style={{
                      borderColor: hex,
                      backgroundColor: isDone ? hex : "transparent",
                    }}
                  >
                    {isDone && (
                      <Check
                        className="w-3.5 h-3.5 text-background"
                        strokeWidth={3}
                        aria-hidden="true"
                      />
                    )}
                  </button>

                  {/* Name */}
                  <span
                    className={cn(
                      "flex-1 min-w-0 text-sm font-medium transition-all",
                      isDone && "line-through text-muted-foreground"
                    )}
                  >
                    {item.name}
                  </span>

                  {/* Actions */}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="w-7 h-7 shrink-0 opacity-60 hover:opacity-100"
                        aria-label={`Opções de ${item.name}`}
                      >
                        <MoreHorizontal className="w-4 h-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => openEdit(item)}>
                        <Pencil className="w-4 h-4 mr-2" aria-hidden="true" />
                        Editar
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => onDelete(item.id)}
                        className="text-destructive focus:text-destructive"
                      >
                        <Trash2 className="w-4 h-4 mr-2" aria-hidden="true" />
                        Excluir
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      <RoutineItemModal
        open={modalOpen}
        onOpenChange={(open) => {
          setModalOpen(open)
          if (!open) setEditingItem(null)
        }}
        item={editingItem}
        onCreate={onAdd}
        onUpdate={onUpdate}
        onDelete={onDelete}
      />
    </section>
  )
}
