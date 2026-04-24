"use client"

import { useEffect, useMemo, useState } from "react"
import { cn } from "@/lib/utils"

/**
 * A single ring dataset.
 *
 * `current / target` drives the ring fill. We keep `value` (percentage)
 * as an independent, already-clamped number so the consumer can still
 * show the percentage label without re-deriving it on every render.
 */
export interface ActivityRingData {
  /** Short uppercase caption shown beside the ring (e.g. "ROTINAS"). */
  label: string
  /** Percentage 0-100. Already clamped by the parent. */
  value: number
  /** Base stroke colour; the gradient stop is derived automatically. */
  color: string
  /** Diameter in px. Rings must be nested, so each must be smaller. */
  size: number
  /** Current numerator, in the unit below. */
  current: number
  /** Daily target / denominator. */
  target: number
  /** Short unit label (e.g. "TAREFAS", "MIN", "PÁGINAS"). */
  unit: string
}

interface ActivityRingsProps {
  /** 3 rings, ordered outer → inner. */
  data: ActivityRingData[]
  /** Optional headline, e.g. "Anéis de Atividade". */
  title?: string
  className?: string
}

/**
 * Brighten a hex colour by mixing it toward white. Produces the
 * gradient end-stop so the ring keeps the Apple-Watch "glowing"
 * feel without hard-coding a second palette. Falls back to the
 * input colour on parse errors.
 */
function lighten(hex: string, amount = 0.35): string {
  const normalized = hex.replace("#", "")
  if (normalized.length !== 6) return hex
  const r = parseInt(normalized.slice(0, 2), 16)
  const g = parseInt(normalized.slice(2, 4), 16)
  const b = parseInt(normalized.slice(4, 6), 16)
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return hex
  const mix = (c: number) => Math.round(c + (255 - c) * amount)
  const to2 = (n: number) => n.toString(16).padStart(2, "0")
  return `#${to2(mix(r))}${to2(mix(g))}${to2(mix(b))}`
}

interface CircleProgressProps {
  data: ActivityRingData
  /** Nesting index — used to stagger the mount animation. */
  index: number
  /** One-shot "animate from 0 on mount" toggle. */
  mounted: boolean
}

function CircleProgress({ data, index, mounted }: CircleProgressProps) {
  const strokeWidth = 16
  const radius = (data.size - strokeWidth) / 2
  const circumference = radius * 2 * Math.PI
  // strokeDashoffset goes from `circumference` (empty) to a fraction
  // of it (filled). We also clamp `value` defensively.
  const clamped = Math.max(0, Math.min(100, data.value))
  const targetOffset = ((100 - clamped) / 100) * circumference
  const offset = mounted ? targetOffset : circumference

  const gradientId = useMemo(
    () => `ring-gradient-${data.label.toLowerCase()}`,
    [data.label]
  )
  const gradientUrl = `url(#${gradientId})`
  const lightStop = useMemo(() => lighten(data.color, 0.35), [data.color])

  return (
    <div
      className={cn(
        "absolute inset-0 flex items-center justify-center",
        "transition-all duration-700 ease-out will-change-transform",
        mounted ? "opacity-100 scale-100" : "opacity-0 scale-90"
      )}
      style={{ transitionDelay: `${index * 120}ms` }}
    >
      <svg
        aria-label={`${data.label} — ${Math.round(clamped)}%`}
        role="img"
        className="-rotate-90 transform"
        height={data.size}
        viewBox={`0 0 ${data.size} ${data.size}`}
        width={data.size}
      >
        <defs>
          <linearGradient id={gradientId} x1="0%" x2="100%" y1="0%" y2="100%">
            <stop offset="0%" stopColor={data.color} stopOpacity={1} />
            <stop offset="100%" stopColor={lightStop} stopOpacity={1} />
          </linearGradient>
        </defs>
        {/* Track — subtle rail so empty rings still read. */}
        <circle
          cx={data.size / 2}
          cy={data.size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-muted/50"
        />
        {/* Fill — animated via CSS transition on strokeDashoffset. */}
        <circle
          cx={data.size / 2}
          cy={data.size / 2}
          r={radius}
          fill="none"
          stroke={gradientUrl}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{
            // A longer transition on mount feels luxurious; we keep
            // the subsequent toggles snappy by re-using the same
            // property so interactive CRUD updates animate live.
            transition: `stroke-dashoffset 900ms cubic-bezier(0.22, 1, 0.36, 1) ${
              index * 120
            }ms`,
            filter: "drop-shadow(0 0 6px rgba(104, 64, 255, 0.15))",
          }}
        />
      </svg>
    </div>
  )
}

/**
 * Numeric legend rendered to the right (desktop) / below (mobile)
 * of the rings. Each row matches its ring by colour and label.
 */
function RingsLegend({ data }: { data: ActivityRingData[] }) {
  return (
    <div className="flex flex-col gap-5">
      {data.map((activity) => {
        const pct = Math.round(Math.max(0, Math.min(100, activity.value)))
        return (
          <div key={activity.label} className="flex flex-col">
            <div className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 rounded-full shrink-0"
                style={{ backgroundColor: activity.color }}
              />
              <span className="text-xs font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                {activity.label}
              </span>
              <span className="ml-auto text-xs tabular-nums text-muted-foreground">
                {pct}%
              </span>
            </div>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span
                className="text-2xl font-semibold tabular-nums"
                style={{ color: activity.color }}
              >
                {activity.current}
              </span>
              <span className="text-sm text-muted-foreground tabular-nums">
                / {activity.target}
              </span>
              <span className="ml-1 text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
                {activity.unit}
              </span>
            </div>
          </div>
        )
      })}
    </div>
  )
}

/**
 * ActivityRings
 *
 * Refactored from the Kokonut UI `AppleActivityCard`. Originally
 * hard-coded to Apple Health's Move / Exercise / Stand metrics — we
 * now take a fully dynamic `data` prop so the rings can mirror any
 * live store state (routines done, focus minutes, pages read).
 *
 * The rings are **nested** by CSS-absolute positioning: the canvas
 * sizes itself to the largest ring and everything else stacks on top,
 * vertically centred. Mount animation runs once; subsequent data
 * changes animate only the `strokeDashoffset` on each fill, which is
 * exactly what React-from-state requires to feel reactive.
 */
export function ActivityRings({
  data,
  title,
  className,
}: ActivityRingsProps) {
  const [mounted, setMounted] = useState(false)

  // One-shot enter animation, queued after paint.
  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true))
    return () => cancelAnimationFrame(id)
  }, [])

  // Largest ring drives the canvas footprint.
  const canvasSize = useMemo(
    () => (data.length > 0 ? Math.max(...data.map((d) => d.size)) : 0),
    [data]
  )

  return (
    <div
      className={cn(
        "relative mx-auto w-full max-w-3xl rounded-3xl p-6 md:p-8",
        "bg-card/40 border border-border",
        className
      )}
    >
      <div className="flex flex-col items-center gap-6 md:gap-8">
        {title ? (
          <h2
            className={cn(
              "font-semibold text-xl md:text-2xl tracking-tight",
              "transition-all duration-500",
              mounted ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-2"
            )}
          >
            {title}
          </h2>
        ) : null}

        <div
          className={cn(
            "flex flex-col md:flex-row items-center gap-8 md:gap-12",
            "w-full justify-center"
          )}
        >
          {/* Rings canvas. Square aspect via explicit w/h; rings nest
              absolutely inside. */}
          <div
            className="relative shrink-0"
            style={{ width: canvasSize, height: canvasSize }}
          >
            {data.map((activity, index) => (
              <CircleProgress
                data={activity}
                index={index}
                key={activity.label}
                mounted={mounted}
              />
            ))}
          </div>

          <div
            className={cn(
              "w-full md:w-auto md:min-w-[200px]",
              "transition-all duration-500 delay-200",
              mounted ? "opacity-100 translate-x-0" : "opacity-0 translate-x-4"
            )}
          >
            <RingsLegend data={data} />
          </div>
        </div>
      </div>
    </div>
  )
}
