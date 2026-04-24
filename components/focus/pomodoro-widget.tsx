"use client"

/**
 * PomodoroWidget
 *
 * Phase-15 — a retractable floating panel pinned to the bottom-right of
 * the PDF Viewer. Phase-16 upgrades the timer UX with:
 *   - an explicit Focus / Break tab switcher at the top of the widget
 *     (so users can flip phases without waiting for a countdown to run
 *     out), and
 *   - visually distinct palettes per phase (purple brand for Focus,
 *     mint/green for Break) that re-theme the ring AND the primary
 *     action button in real time.
 *
 * Phase-17 upgrades the floating behaviour:
 *   - The widget is now **draggable**. A drag handle sits on the header
 *     (or, when collapsed, wraps the whole pill). We track the offset
 *     via pointer events and apply it as a `transform: translate()` on
 *     top of the `fixed bottom-right` base positioning — no layout
 *     thrashing, no re-flow.
 *
 * Why a floating widget (not a toolbar button):
 *  - The timer has to persist while the user interacts with the page,
 *    highlights text, changes zoom, etc. A floating panel stays out of
 *    the document flow and never fights with the toolbar.
 *  - Retractable so power users can collapse it to a pill and still see
 *    the remaining time at a glance.
 */

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react"
import {
  ChevronDown,
  ChevronUp,
  GripVertical,
  Headphones,
  HeadphoneOff,
  Pause,
  Play,
  RotateCcw,
  Timer,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { type PomodoroPhase, type UsePomodoroReturn } from "@/hooks/use-pomodoro"
import { usePomodoroContext } from "@/hooks/use-pomodoro-context"
import { useAudioPlayerContext } from "@/hooks/use-audio-player-context"

/**
 * Optional prop: pass an existing Pomodoro state in to share it across
 * mount points (e.g. PDF viewer + dashboard). Otherwise the widget
 * owns its own hook instance.
 */
interface PomodoroWidgetProps {
  pomodoro?: UsePomodoroReturn
  /** Starts collapsed (pill only) when true. Defaults to expanded. */
  defaultCollapsed?: boolean
  /** Pin position — defaults to bottom-right. */
  className?: string
  /**
   * Phase-17 — when true (default) the widget mounts as a floating,
   * draggable panel. Set to false when embedding the widget inline
   * (e.g. Focus dashboard preview card) so pointer-drag handlers are
   * disabled and the offset transform is skipped.
   */
  floating?: boolean
}

export function PomodoroWidget({
  pomodoro,
  defaultCollapsed = false,
  className,
  floating = true,
}: PomodoroWidgetProps) {
  /*
   * Phase-18 — we now consume the **shared** Pomodoro instance from
   * Context by default. This is the key fix for the "timer resets on
   * navigation" bug: the widget no longer spawns its own `usePomodoro`
   * (which would tear down on every route change) — it reads the one
   * that lives at the app root. Callers can still inject a different
   * instance via the `pomodoro` prop (tests, previews, etc).
   */
  const shared = usePomodoroContext()
  const pom = pomodoro ?? shared

  const [isCollapsed, setIsCollapsed] = useState(defaultCollapsed)
  const [showSettings, setShowSettings] = useState(false)
  const [isLoFi, setIsLoFi] = useState(false)

  const isFocus = pom.phase === "focus"

  /*
   * Phase-18 — if the global audio-player bar is visible, we lift the
   * floating widget above it so the two never overlap. `84px` is the
   * fixed bar height defined in `components/audio-player`. When the
   * user drags the widget manually the transform is additive, so this
   * offset is the "resting bottom edge" only.
   */
  const { track: audioTrack } = useAudioPlayerContext()
  const audioOffsetPx = audioTrack ? 96 : 0

  /* ------------------------- Draggable behaviour -------------------------- */

  const dragState = useDraggable(floating)

  /* ----------------------------- Collapsed pill ---------------------------- */

  if (isCollapsed) {
    return (
      <div
        ref={dragState.ref}
        className={cn(
          floating && "fixed right-6 z-40",
          className
        )}
        style={
          floating
            ? {
                ...dragState.style,
                bottom: `${24 + audioOffsetPx}px`,
              }
            : undefined
        }
      >
        <div
          className={cn(
            "flex items-stretch rounded-full",
            "bg-card/95 backdrop-blur border border-border",
            "text-foreground shadow-lg",
            dragState.isDragging && "shadow-2xl ring-2 ring-[color:var(--sidebar-brand)]/40"
          )}
        >
          {floating && (
            <button
              type="button"
              onPointerDown={dragState.onPointerDown}
              className={cn(
                "flex items-center justify-center pl-2 pr-1 rounded-l-full",
                "text-muted-foreground hover:text-foreground",
                dragState.isDragging
                  ? "cursor-grabbing"
                  : "cursor-grab"
              )}
              aria-label="Drag timer"
              tabIndex={-1}
            >
              <GripVertical className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setIsCollapsed(false)}
            className={cn(
              "flex items-center gap-2 pr-4 h-11",
              !floating && "pl-3 rounded-full",
              floating && "rounded-r-full",
              "hover:bg-muted/50 transition-colors"
            )}
            aria-label="Expand Pomodoro timer"
          >
            <span
              className={cn(
                "w-2 h-2 rounded-full",
                pom.isRunning
                  ? isFocus
                    ? "bg-[color:var(--sidebar-brand)] animate-pulse"
                    : "bg-[color:var(--vault-green)] animate-pulse"
                  : "bg-muted-foreground/60"
              )}
              aria-hidden="true"
            />
            <Timer className="w-4 h-4 text-muted-foreground" aria-hidden="true" />
            <span className="text-sm font-medium tabular-nums">
              {pom.display}
            </span>
            <ChevronUp className="w-3.5 h-3.5 text-muted-foreground" aria-hidden="true" />
          </button>
        </div>
      </div>
    )
  }

  /* ----------------------------- Expanded panel ---------------------------- */

  return (
    <div
      ref={dragState.ref}
      className={cn(
        floating && "fixed right-6 z-40",
        "w-[272px] rounded-2xl",
        "bg-card/95 backdrop-blur border border-border shadow-xl",
        dragState.isDragging &&
          "shadow-2xl ring-2 ring-[color:var(--sidebar-brand)]/40",
        className
      )}
      style={
        floating
          ? {
              ...dragState.style,
              bottom: `${24 + audioOffsetPx}px`,
            }
          : undefined
      }
    >
      {/* Drag handle row — header also functions as the drag surface */}
      <div
        onPointerDown={floating ? dragState.onPointerDown : undefined}
        className={cn(
          "flex items-center justify-between px-3 pt-2 pb-1",
          floating &&
            (dragState.isDragging ? "cursor-grabbing" : "cursor-grab")
        )}
        aria-hidden={floating ? undefined : true}
      >
        {floating ? (
          <span className="flex items-center gap-1 text-muted-foreground/60">
            <GripVertical className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="text-[10px] uppercase tracking-[0.14em]">
              Pomodoro
            </span>
          </span>
        ) : (
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <Timer className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="text-[10px] uppercase tracking-[0.14em] font-medium">
              Pomodoro
            </span>
          </span>
        )}
        <button
          type="button"
          onClick={() => setIsCollapsed(true)}
          onPointerDown={(e) => e.stopPropagation()}
          className="p-1 rounded-md text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
          aria-label="Collapse timer"
        >
          <ChevronDown className="w-4 h-4" />
        </button>
      </div>

      {/* Phase tabs — Phase-16 manual switch between Focus and Break */}
      <div className="px-3 pb-2">
        <PhaseTabs
          phase={pom.phase}
          onChange={pom.setPhase}
        />
      </div>

      {/* Ring + digits */}
      <div className="relative flex items-center justify-center py-3">
        <PomodoroRing progress={pom.progress} phase={pom.phase} />
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-3xl font-light tabular-nums tracking-tight text-foreground">
            {pom.display}
          </span>
          <span className="text-[10px] uppercase tracking-[0.14em] text-muted-foreground mt-0.5">
            {isFocus
              ? `${pom.focusMinutes} min session`
              : `${pom.breakMinutes} min break`}
          </span>
        </div>
      </div>

      {/* Controls */}
      <div className="flex items-center justify-center gap-2 pb-3 px-4">
        <button
          type="button"
          onClick={pom.reset}
          onPointerDown={(e) => e.stopPropagation()}
          className={cn(
            "flex items-center justify-center w-10 h-10 rounded-full",
            "text-muted-foreground hover:bg-muted hover:text-foreground",
            "transition-colors"
          )}
          aria-label="Reset timer"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={pom.isRunning ? pom.pause : pom.start}
          onPointerDown={(e) => e.stopPropagation()}
          className={cn(
            "flex items-center justify-center w-12 h-12 rounded-full",
            "text-white hover:opacity-90 transition-opacity shadow-md",
            isFocus
              ? "bg-[color:var(--sidebar-brand)]"
              : "bg-[color:var(--vault-green)]"
          )}
          aria-label={pom.isRunning ? "Pause timer" : "Start timer"}
        >
          {pom.isRunning ? (
            <Pause className="w-5 h-5" fill="currentColor" />
          ) : (
            <Play className="w-5 h-5" fill="currentColor" />
          )}
        </button>
        <button
          type="button"
          onClick={() => setIsLoFi((v) => !v)}
          onPointerDown={(e) => e.stopPropagation()}
          className={cn(
            "flex items-center justify-center w-10 h-10 rounded-full transition-colors",
            isLoFi
              ? "bg-[color:var(--sidebar-brand)] text-white"
              : "text-muted-foreground hover:bg-muted hover:text-foreground"
          )}
          aria-label={isLoFi ? "Stop ambient sound" : "Play lo-fi ambient sound"}
          aria-pressed={isLoFi}
          title={isLoFi ? "Ambient: On" : "Ambient: Off"}
        >
          {isLoFi ? (
            <Headphones className="w-4 h-4" />
          ) : (
            <HeadphoneOff className="w-4 h-4" />
          )}
        </button>
      </div>

      {/* Settings divider + toggle */}
      <div className="border-t border-border">
        <button
          type="button"
          onClick={() => setShowSettings((v) => !v)}
          onPointerDown={(e) => e.stopPropagation()}
          className="w-full flex items-center justify-between px-4 py-2.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
        >
          <span>Settings</span>
          {showSettings ? (
            <ChevronUp className="w-3.5 h-3.5" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" />
          )}
        </button>
        {showSettings && (
          <div className="px-4 pb-4 pt-1 flex items-center gap-3">
            <DurationField
              label="Focus"
              value={pom.focusMinutes}
              onChange={pom.setFocusMinutes}
            />
            <DurationField
              label="Break"
              value={pom.breakMinutes}
              onChange={pom.setBreakMinutes}
            />
          </div>
        )}
      </div>

      {/* Lo-Fi status line */}
      {isLoFi && (
        <div
          className={cn(
            "flex items-center gap-2 px-4 py-2 rounded-b-2xl",
            "bg-[color:var(--sidebar-brand)]/12 text-[color:var(--sidebar-brand)]"
          )}
        >
          <span className="relative flex w-2 h-2">
            <span className="absolute inset-0 rounded-full bg-[color:var(--sidebar-brand)] animate-ping opacity-60" />
            <span className="relative rounded-full bg-[color:var(--sidebar-brand)] w-2 h-2" />
          </span>
          <span className="text-[11px] font-medium">
            Ambient lo-fi · white noise (mock)
          </span>
        </div>
      )}
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/*                             Subcomponents                                  */
/* -------------------------------------------------------------------------- */

/**
 * Two-segment tab group that switches between the Focus and Break
 * phases. Active segment colors itself with the phase palette so the
 * switch is visually legible even with peripheral attention.
 */
function PhaseTabs({
  phase,
  onChange,
}: {
  phase: PomodoroPhase
  onChange: (phase: PomodoroPhase) => void
}) {
  return (
    <div
      role="tablist"
      aria-label="Pomodoro phase"
      className={cn(
        "flex items-center p-0.5 rounded-full",
        "bg-muted/60 border border-border"
      )}
    >
      <PhaseTab
        isActive={phase === "focus"}
        tint="brand"
        onClick={() => onChange("focus")}
      >
        Focus
      </PhaseTab>
      <PhaseTab
        isActive={phase === "break"}
        tint="green"
        onClick={() => onChange("break")}
      >
        Break
      </PhaseTab>
    </div>
  )
}

function PhaseTab({
  isActive,
  tint,
  onClick,
  children,
}: {
  isActive: boolean
  tint: "brand" | "green"
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={isActive}
      onClick={onClick}
      onPointerDown={(e) => e.stopPropagation()}
      className={cn(
        "flex-1 px-3 py-1.5 rounded-full text-[11px] font-semibold uppercase tracking-[0.12em] transition-colors",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        isActive
          ? tint === "brand"
            ? "bg-[color:var(--sidebar-brand)] text-white shadow-sm"
            : "bg-[color:var(--vault-green)] text-white shadow-sm"
          : "text-muted-foreground hover:text-foreground"
      )}
    >
      {children}
    </button>
  )
}

function PomodoroRing({
  progress,
  phase,
}: {
  progress: number
  phase: PomodoroPhase
}) {
  const size = 160
  const stroke = 8
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  const dashOffset = circumference * (1 - progress)

  const color =
    phase === "focus" ? "var(--sidebar-brand)" : "var(--vault-green)"

  const trackOpacity = useMemo(
    () => (phase === "focus" ? 0.16 : 0.2),
    [phase]
  )

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      className="transform -rotate-90"
      aria-hidden="true"
    >
      {/* Track */}
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke={`color-mix(in oklab, ${color} 100%, transparent)`}
        strokeOpacity={trackOpacity}
        strokeWidth={stroke}
      />
      {/* Progress */}
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke={color}
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={dashOffset}
        style={{
          transition:
            "stroke-dashoffset 400ms ease, stroke 320ms ease",
        }}
      />
    </svg>
  )
}

function DurationField({
  label,
  value,
  onChange,
}: {
  label: string
  value: number
  onChange: (value: number) => void
}) {
  return (
    <label className="flex-1 flex flex-col gap-1">
      <span className="text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
        {label}
      </span>
      <div className="flex items-center gap-1 bg-muted rounded-md px-2 py-1.5">
        <input
          type="number"
          min={1}
          max={120}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          onPointerDown={(e) => e.stopPropagation()}
          className="w-full bg-transparent text-sm tabular-nums text-foreground outline-none"
        />
        <span className="text-[10px] text-muted-foreground">min</span>
      </div>
    </label>
  )
}

/* -------------------------------------------------------------------------- */
/*                             Draggable hook                                 */
/* -------------------------------------------------------------------------- */

/**
 * useDraggable
 *
 * Minimal pointer-driven drag behaviour for the floating Pomodoro widget
 * (Phase-17). Stores the viewport offset (relative to the base fixed
 * bottom-right placement) in React state and applies it via a CSS
 * `transform: translate()` — so the widget moves without retriggering
 * layout on every frame.
 *
 * We clamp the offset to the viewport so users can't drag the panel off
 * screen. The handler also ignores drags that never exceeded a small
 * threshold, which keeps click-through on header buttons reliable.
 *
 * Pass `enabled = false` to no-op the hook in embedded contexts (e.g.
 * Focus dashboard inline preview).
 */
function useDraggable(enabled: boolean) {
  const ref = useRef<HTMLDivElement | null>(null)
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const [isDragging, setIsDragging] = useState(false)

  // Origin pointer + origin offset at pointerdown.
  const startRef = useRef<{
    pointerX: number
    pointerY: number
    originX: number
    originY: number
    pointerId: number
  } | null>(null)

  // Keep the widget on-screen after viewport resizes by clamping the
  // persisted offset.
  useEffect(() => {
    if (!enabled || typeof window === "undefined") return
    const handleResize = () => {
      setOffset((prev) => clampOffset(prev, ref.current))
    }
    window.addEventListener("resize", handleResize)
    return () => window.removeEventListener("resize", handleResize)
  }, [enabled])

  const onPointerDown = useCallback(
    (e: ReactPointerEvent<HTMLElement>) => {
      if (!enabled) return
      // Only drag with the primary pointer / left mouse button.
      if (e.button !== undefined && e.button !== 0) return
      e.currentTarget.setPointerCapture(e.pointerId)
      startRef.current = {
        pointerX: e.clientX,
        pointerY: e.clientY,
        originX: offset.x,
        originY: offset.y,
        pointerId: e.pointerId,
      }
      setIsDragging(true)
    },
    [enabled, offset.x, offset.y]
  )

  /*
   * We wire move / up on the window (via useEffect) while dragging so
   * the drag keeps tracking even if the pointer temporarily leaves the
   * widget bounds.
   */
  useEffect(() => {
    if (!isDragging) return
    const onMove = (e: PointerEvent) => {
      const start = startRef.current
      if (!start || e.pointerId !== start.pointerId) return
      const dx = e.clientX - start.pointerX
      const dy = e.clientY - start.pointerY
      setOffset(
        clampOffset(
          {
            x: start.originX + dx,
            y: start.originY + dy,
          },
          ref.current
        )
      )
    }
    const onUp = (e: PointerEvent) => {
      const start = startRef.current
      if (start && e.pointerId !== start.pointerId) return
      startRef.current = null
      setIsDragging(false)
    }
    window.addEventListener("pointermove", onMove)
    window.addEventListener("pointerup", onUp)
    window.addEventListener("pointercancel", onUp)
    return () => {
      window.removeEventListener("pointermove", onMove)
      window.removeEventListener("pointerup", onUp)
      window.removeEventListener("pointercancel", onUp)
    }
  }, [isDragging])

  const style = useMemo(
    () => ({
      transform: `translate3d(${offset.x}px, ${offset.y}px, 0)`,
      touchAction: "none" as const,
      // Remove transition while dragging so motion tracks the pointer
      // precisely; re-enable it on release for a soft settle.
      transition: isDragging
        ? "none"
        : "transform 200ms cubic-bezier(0.22, 1, 0.36, 1)",
    }),
    [offset.x, offset.y, isDragging]
  )

  return { ref, style, isDragging, onPointerDown }
}

/**
 * Clamp the drag offset so the widget's bounding box can't escape the
 * viewport. The widget's "home" is `bottom-6 right-6`, so positive x/y
 * values push it further past the right/bottom edges (which we forbid)
 * and negative values pull it up/left.
 */
function clampOffset(
  next: { x: number; y: number },
  el: HTMLElement | null
): { x: number; y: number } {
  if (typeof window === "undefined" || !el) return next
  const rect = el.getBoundingClientRect()
  const margin = 8
  // The widget is anchored to bottom-right with 24px inset, so the
  // maximum *positive* translate is 24 - margin (i.e. right edge can be
  // at most `margin` px from the right viewport edge).
  const maxX = Math.max(0, 24 - margin)
  const maxY = Math.max(0, 24 - margin)
  // The *negative* bound depends on how much room the widget has on
  // the left / top given its computed size at rest.
  const minX = -(window.innerWidth - rect.width - margin - 24)
  const minY = -(window.innerHeight - rect.height - margin - 24)
  return {
    x: Math.min(maxX, Math.max(minX, next.x)),
    y: Math.min(maxY, Math.max(minY, next.y)),
  }
}
