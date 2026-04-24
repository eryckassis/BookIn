"use client"

import { useMemo } from "react"
import type { DailyRoutineItem, FocusStats, RoutineColorId } from "@/types/pdf"
import { cn } from "@/lib/utils"
import { ActivityRings, type ActivityRingData } from "./activity-rings"
import { RoutineTracker } from "./routine-tracker"
import { toDateKey } from "./planner-helpers"

/**
 * Daily targets for the rings. Kept as module constants so tests and
 * designers can tune them in one place instead of hunting through JSX.
 */
const FOCUS_DAILY_TARGET_MIN = 120
const READING_DAILY_TARGET_PAGES = 20

/**
 * Brand palette for the rings. The outer ring is our brand rose, the
 * middle is violet (the design-system primary), and the inner uses
 * a soft teal for a calm, minimalist contrast — exactly as spec'd.
 */
const RING_COLORS = {
  routines: "#EC4899", // rose-500
  focus: "#7C3AED", // violet-600
  reading: "#06B6D4", // cyan-500
} as const

/**
 * Fixed nesting sizes — outer > middle > inner so all three rings
 * read as a single concentric system.
 */
const RING_SIZES = {
  routines: 220,
  focus: 172,
  reading: 124,
} as const

interface RoutineDashboardProps {
  /** User's habit catalogue. */
  routineItems: DailyRoutineItem[]
  /** `dateKey → itemId[]` completion map. */
  routineCompletions: Record<string, string[]>
  /** Live focus telemetry from the store. */
  focusStats: FocusStats
  onAddRoutineItem: (input: { name: string; colorId: RoutineColorId }) => void
  onUpdateRoutineItem: (
    id: string,
    updates: Partial<Pick<DailyRoutineItem, "name" | "colorId">>
  ) => void
  onDeleteRoutineItem: (id: string) => void
  onToggleRoutineComplete: (dateKey: string, itemId: string) => void
}

/**
 * RoutineDashboard
 *
 * Phase-23 layout that marries the gamified "Activity Rings" to the
 * existing interactive routine checklist. The split view reinforces
 * the cause-and-effect relationship: every checkbox toggle travels
 * through the Zustand-style store → `routineCompletions` → the outer
 * ring's `value` prop → an animated `strokeDashoffset`.
 *
 * - Desktop: 2-column grid. Rings centred on the left; the
 *   checklist fills the right column, scroll-friendly and roomy.
 * - Mobile: stacked vertically, rings on top, list below.
 */
export function RoutineDashboard({
  routineItems,
  routineCompletions,
  focusStats,
  onAddRoutineItem,
  onUpdateRoutineItem,
  onDeleteRoutineItem,
  onToggleRoutineComplete,
}: RoutineDashboardProps) {
  // Today's completion count — recomputed on every render so the
  // ring reacts the instant `routineCompletions` changes.
  const today = useMemo(() => new Date(), [])
  const todayKey = toDateKey(today)
  const completedToday = routineCompletions[todayKey] ?? []
  const totalHabits = routineItems.length
  const doneHabits = completedToday.length
  const routinesPct =
    totalHabits === 0 ? 0 : (doneHabits / totalHabits) * 100

  // Focus is already live telemetry from the store. Target 120 min.
  const focusMinutes = focusStats.minutesToday ?? 0
  const focusPct = Math.min(
    100,
    (focusMinutes / FOCUS_DAILY_TARGET_MIN) * 100
  )

  // Pages read derives from focus telemetry: the reader averages
  // `pagesPerHour` across `minutesToday`. Gives us a reactive signal
  // without adding a whole new store slice just for the demo.
  const pagesRead = Math.round(
    (focusStats.pagesPerHour ?? 0) * (focusMinutes / 60)
  )
  const readingPct = Math.min(
    100,
    (pagesRead / READING_DAILY_TARGET_PAGES) * 100
  )

  const rings: ActivityRingData[] = useMemo(
    () => [
      {
        label: "ROTINAS",
        value: routinesPct,
        color: RING_COLORS.routines,
        size: RING_SIZES.routines,
        current: doneHabits,
        target: totalHabits,
        unit: "TAREFAS",
      },
      {
        label: "FOCO",
        value: focusPct,
        color: RING_COLORS.focus,
        size: RING_SIZES.focus,
        current: focusMinutes,
        target: FOCUS_DAILY_TARGET_MIN,
        unit: "MIN",
      },
      {
        label: "LEITURA",
        value: readingPct,
        color: RING_COLORS.reading,
        size: RING_SIZES.reading,
        current: pagesRead,
        target: READING_DAILY_TARGET_PAGES,
        unit: "PÁGINAS",
      },
    ],
    [
      routinesPct,
      doneHabits,
      totalHabits,
      focusPct,
      focusMinutes,
      readingPct,
      pagesRead,
    ]
  )

  return (
    <section
      className={cn(
        "grid gap-6",
        // Mobile → stacked. Desktop → left rings, right list.
        "grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,420px)]"
      )}
      aria-label="Painel de rotinas diárias"
    >
      {/* Rings column — sticky on desktop so the gamified feedback
          stays on-screen while the user scrolls the habit list. */}
      <div className="lg:sticky lg:top-4 self-start">
        <ActivityRings data={rings} title="Seu dia em anéis" />
      </div>

      {/* Checklist column. */}
      <RoutineTracker
        items={routineItems}
        completions={routineCompletions}
        onAdd={onAddRoutineItem}
        onUpdate={onUpdateRoutineItem}
        onDelete={onDeleteRoutineItem}
        onToggleComplete={onToggleRoutineComplete}
      />
    </section>
  )
}
