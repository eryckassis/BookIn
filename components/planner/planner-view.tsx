"use client"

import { ArrowLeft, CalendarDays, ListChecks } from "lucide-react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import type {
  CalendarEvent,
  CalendarEventCategoryId,
  DailyRoutineItem,
  FocusStats,
  RoutineColorId,
} from "@/types/pdf"
import { SmartCalendar } from "./smart-calendar"
import { RoutineDashboard } from "./routine-dashboard"

interface PlannerViewProps {
  events: CalendarEvent[]
  routineItems: DailyRoutineItem[]
  routineCompletions: Record<string, string[]>
  /** Phase-23 — live focus telemetry that drives the middle ring. */
  focusStats: FocusStats
  onAddEvent: (input: {
    title: string
    date: string
    category: CalendarEventCategoryId
    color?: string
    notes?: string
  }) => void
  onUpdateEvent: (
    id: string,
    updates: Partial<
      Pick<CalendarEvent, "title" | "date" | "category" | "color" | "notes">
    >
  ) => void
  onDeleteEvent: (id: string) => void
  onAddRoutineItem: (input: { name: string; colorId: RoutineColorId }) => void
  onUpdateRoutineItem: (
    id: string,
    updates: Partial<Pick<DailyRoutineItem, "name" | "colorId">>
  ) => void
  onDeleteRoutineItem: (id: string) => void
  onToggleRoutineComplete: (dateKey: string, itemId: string) => void
  onBack: () => void
}

/**
 * PlannerView
 *
 * Top-level container for the Phase-22 productivity suite. A two-
 * tab layout keeps the Smart Calendar and the Routine Tracker
 * conceptually paired while giving each its own full-bleed canvas.
 *
 * We intentionally avoid a split-screen default so readers on
 * narrow windows never see the tracker compressed to an unusable
 * width. The tab pattern is also what the brief asked for
 * ("como uma aba ou painel integrado").
 */
export function PlannerView({
  events,
  routineItems,
  routineCompletions,
  focusStats,
  onAddEvent,
  onUpdateEvent,
  onDeleteEvent,
  onAddRoutineItem,
  onUpdateRoutineItem,
  onDeleteRoutineItem,
  onToggleRoutineComplete,
  onBack,
}: PlannerViewProps) {
  return (
    <div className={cn("flex flex-col gap-6 px-6 md:px-8 py-6 w-full")}>
      {/* Title row */}
      <header className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onBack}
            aria-label="Voltar"
          >
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">
              Agenda e Rotinas
            </h1>
            <p className="text-sm text-muted-foreground">
              Organize seus afazeres e hábitos diários em um só lugar.
            </p>
          </div>
        </div>
      </header>

      <Tabs defaultValue="calendar" className="w-full">
        <TabsList className="w-fit">
          <TabsTrigger value="calendar" className="gap-2">
            <CalendarDays className="w-4 h-4" aria-hidden="true" />
            Calendário
          </TabsTrigger>
          <TabsTrigger value="routines" className="gap-2">
            <ListChecks className="w-4 h-4" aria-hidden="true" />
            Rotinas diárias
          </TabsTrigger>
        </TabsList>

        <TabsContent value="calendar" className="mt-4">
          <SmartCalendar
            events={events}
            onCreate={onAddEvent}
            onUpdate={onUpdateEvent}
            onDelete={onDeleteEvent}
          />
        </TabsContent>

        <TabsContent value="routines" className="mt-4">
          {/* Phase-23 — gamified dashboard (Activity Rings + checklist). */}
          <RoutineDashboard
            routineItems={routineItems}
            routineCompletions={routineCompletions}
            focusStats={focusStats}
            onAddRoutineItem={onAddRoutineItem}
            onUpdateRoutineItem={onUpdateRoutineItem}
            onDeleteRoutineItem={onDeleteRoutineItem}
            onToggleRoutineComplete={onToggleRoutineComplete}
          />
        </TabsContent>
      </Tabs>
    </div>
  )
}
