"use client"

import { useMemo, useState } from "react"
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  CalendarDays,
} from "lucide-react"
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  isToday,
  parseISO,
  startOfMonth,
  startOfWeek,
  subMonths,
} from "date-fns"
import { ptBR } from "date-fns/locale"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  CALENDAR_EVENT_CATEGORIES,
  getEventCategory,
  type CalendarEvent,
  type CalendarEventCategoryId,
} from "@/types/pdf"
import { CATEGORY_ICONS, toDateKey } from "./planner-helpers"
import { EventModal } from "./event-modal"

interface SmartCalendarProps {
  events: CalendarEvent[]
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

const WEEKDAY_LABELS = ["D", "S", "T", "Q", "Q", "S", "S"] as const

/**
 * SmartCalendar
 *
 * Custom month-grid calendar built on `date-fns`. The layout is a
 * plain flex/grid combo (no react-day-picker) so we have full
 * control over the day-cell visuals — notably the three-dot event
 * preview at the bottom of each square.
 */
export function SmartCalendar({
  events,
  onCreate,
  onUpdate,
  onDelete,
}: SmartCalendarProps) {
  const [cursor, setCursor] = useState<Date>(new Date())
  const [selectedDate, setSelectedDate] = useState<Date>(new Date())
  const [modalOpen, setModalOpen] = useState(false)
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null)

  /**
   * Build a (weeks × 7) matrix of dates covering the visible month.
   * Starting on Sunday matches the Portuguese-BR convention; we pass
   * `weekStartsOn: 0` to both `startOfWeek` and `endOfWeek` to lock
   * that in.
   */
  const days = useMemo(() => {
    const start = startOfWeek(startOfMonth(cursor), { weekStartsOn: 0 })
    const end = endOfWeek(endOfMonth(cursor), { weekStartsOn: 0 })
    return eachDayOfInterval({ start, end })
  }, [cursor])

  /**
   * Index events by date key → array, so the grid's inner loop is
   * O(1) per cell instead of filtering the full list every render.
   */
  const eventsByDate = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>()
    for (const ev of events) {
      const list = map.get(ev.date) ?? []
      list.push(ev)
      map.set(ev.date, list)
    }
    return map
  }, [events])

  const selectedKey = toDateKey(selectedDate)
  const eventsOnSelected = eventsByDate.get(selectedKey) ?? []
  eventsOnSelected.sort((a, b) => a.createdAt - b.createdAt)

  const openCreate = (date: Date) => {
    setSelectedDate(date)
    setEditingEvent(null)
    setModalOpen(true)
  }

  const openEdit = (ev: CalendarEvent) => {
    setEditingEvent(ev)
    setModalOpen(true)
  }

  return (
    <div className="flex flex-col lg:flex-row gap-6 w-full">
      {/* --------------------------- Month grid --------------------------- */}
      <section className="flex-1 min-w-0 flex flex-col gap-4 rounded-2xl border border-border bg-card/40 p-5">
        {/* Header */}
        <header className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setCursor((c) => subMonths(c, 1))}
              aria-label="Mês anterior"
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <h2 className="text-xl font-semibold capitalize">
              {format(cursor, "MMMM yyyy", { locale: ptBR })}
            </h2>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setCursor((c) => addMonths(c, 1))}
              aria-label="Próximo mês"
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                const now = new Date()
                setCursor(now)
                setSelectedDate(now)
              }}
            >
              Hoje
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => openCreate(selectedDate)}
            >
              <Plus className="w-4 h-4 mr-1" aria-hidden="true" />
              Novo afazer
            </Button>
          </div>
        </header>

        {/* Weekday strip */}
        <div className="grid grid-cols-7 gap-1 text-xs font-medium text-muted-foreground">
          {WEEKDAY_LABELS.map((label, i) => (
            <div key={i} className="text-center py-1">
              {label}
            </div>
          ))}
        </div>

        {/* Day grid — flex column of weeks so each row stretches equally */}
        <div
          role="grid"
          aria-label="Calendário mensal"
          className="grid grid-cols-7 gap-1 auto-rows-fr"
        >
          {days.map((day) => {
            const key = toDateKey(day)
            const cellEvents = eventsByDate.get(key) ?? []
            const inMonth = isSameMonth(day, cursor)
            const selected = isSameDay(day, selectedDate)
            const today = isToday(day)

            return (
              <button
                key={key}
                role="gridcell"
                type="button"
                onClick={() => setSelectedDate(day)}
                onDoubleClick={() => openCreate(day)}
                aria-selected={selected}
                aria-label={`${format(day, "d 'de' MMMM", { locale: ptBR })}${cellEvents.length ? `, ${cellEvents.length} afazer(es)` : ""}`}
                className={cn(
                  "group relative flex flex-col items-stretch justify-start",
                  "min-h-[88px] p-2 rounded-lg border text-left",
                  "transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  inMonth
                    ? "bg-background/40 hover:bg-muted/50"
                    : "bg-transparent text-muted-foreground/50 hover:bg-muted/30",
                  selected && "border-foreground/40 bg-muted/70",
                  !selected && "border-border/60"
                )}
              >
                <span
                  className={cn(
                    "flex items-center justify-center w-6 h-6 text-xs font-semibold rounded-full mb-1",
                    today && "bg-foreground text-background",
                    !today && selected && "text-foreground",
                    !today && !selected && "text-inherit"
                  )}
                >
                  {format(day, "d")}
                </span>

                {/* Event preview: up to 2 pills + "+N more" */}
                <div className="flex flex-col gap-1 mt-auto">
                  {cellEvents.slice(0, 2).map((ev) => {
                    const cat = getEventCategory(ev.category)
                    const tint = ev.color ?? cat.color
                    return (
                      <span
                        key={ev.id}
                        className="flex items-center gap-1 text-[10px] leading-tight font-medium px-1.5 py-0.5 rounded truncate"
                        style={{
                          backgroundColor: `${tint}22`,
                          color: tint,
                        }}
                        title={ev.title}
                      >
                        <span
                          className="w-1.5 h-1.5 rounded-full shrink-0"
                          style={{ backgroundColor: tint }}
                          aria-hidden="true"
                        />
                        <span className="truncate">{ev.title}</span>
                      </span>
                    )
                  })}
                  {cellEvents.length > 2 && (
                    <span className="text-[10px] text-muted-foreground">
                      +{cellEvents.length - 2} mais
                    </span>
                  )}
                </div>
              </button>
            )
          })}
        </div>

        {/* Category legend */}
        <footer className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-2 border-t border-border/50 text-xs text-muted-foreground">
          {CALENDAR_EVENT_CATEGORIES.map((cat) => {
            const Icon = CATEGORY_ICONS[cat.icon]
            return (
              <span key={cat.id} className="flex items-center gap-1.5">
                <Icon
                  className="w-3.5 h-3.5"
                  style={{ color: cat.color }}
                  aria-hidden="true"
                />
                {cat.label}
              </span>
            )
          })}
        </footer>
      </section>

      {/* -------------------------- Agenda panel -------------------------- */}
      <aside className="w-full lg:w-80 shrink-0 rounded-2xl border border-border bg-card/40 p-5 flex flex-col gap-4 h-fit">
        <header className="flex items-center gap-2">
          <CalendarDays
            className="w-5 h-5 text-muted-foreground"
            aria-hidden="true"
          />
          <div className="flex-1 min-w-0">
            <h3 className="text-sm font-semibold">Próximos afazeres</h3>
            <p className="text-xs text-muted-foreground capitalize">
              {format(selectedDate, "EEEE, d 'de' MMMM", { locale: ptBR })}
            </p>
          </div>
        </header>

        {eventsOnSelected.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 py-8 text-center">
            <CalendarDays
              className="w-8 h-8 text-muted-foreground/60"
              aria-hidden="true"
            />
            <p className="text-sm text-muted-foreground">
              Nenhum afazer neste dia.
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => openCreate(selectedDate)}
            >
              <Plus className="w-4 h-4 mr-1" aria-hidden="true" />
              Adicionar
            </Button>
          </div>
        ) : (
          <ul className="flex flex-col gap-2">
            {eventsOnSelected.map((ev) => {
              const cat = getEventCategory(ev.category)
              const Icon = CATEGORY_ICONS[cat.icon]
              const tint = ev.color ?? cat.color
              return (
                <li key={ev.id}>
                  <button
                    type="button"
                    onClick={() => openEdit(ev)}
                    className={cn(
                      "w-full text-left flex items-start gap-3 p-3 rounded-lg",
                      "border border-border/60 bg-background/40 hover:bg-muted/50",
                      "transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    )}
                  >
                    <span
                      className="w-1 self-stretch rounded-full shrink-0"
                      style={{ backgroundColor: tint }}
                      aria-hidden="true"
                    />
                    <span className="flex-1 min-w-0 flex flex-col gap-1">
                      <span className="flex items-center gap-2">
                        <Icon
                          className="w-3.5 h-3.5 shrink-0"
                          style={{ color: tint }}
                          aria-hidden="true"
                        />
                        <span className="text-xs text-muted-foreground uppercase tracking-wide">
                          {cat.label}
                        </span>
                      </span>
                      <span className="text-sm font-medium text-foreground truncate">
                        {ev.title}
                      </span>
                      {ev.notes && (
                        <span className="text-xs text-muted-foreground line-clamp-2">
                          {ev.notes}
                        </span>
                      )}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        )}

        <div className="mt-auto pt-2 border-t border-border/50 text-xs text-muted-foreground">
          Clique duplo em um dia para adicionar um afazer rápido.
        </div>
      </aside>

      <EventModal
        open={modalOpen}
        onOpenChange={(open) => {
          setModalOpen(open)
          if (!open) setEditingEvent(null)
        }}
        event={editingEvent}
        defaultDate={selectedKey}
        onCreate={(payload) => {
          // Seeded from the selected date when the modal was opened; if
          // the user chose a different date in the picker, respect it.
          onCreate({ ...payload, date: payload.date || selectedKey })
        }}
        onUpdate={onUpdate}
        onDelete={onDelete}
      />
    </div>
  )
}

export function parseDateKey(key: string): Date {
  return parseISO(key)
}
