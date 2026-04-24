"use client"

/**
 * FocusDashboard
 *
 * Phase-15 — the Focus Mode SPA page. Designed as a minimalist stats
 * hub: three hero cards (streak / pages-per-hour / today) and a single
 * weekly chart. Everything is presentational; data comes from the store
 * via `stats` (FocusStats).
 *
 * Design decisions:
 *  - "Cognitive load" matters here, so we keep the palette tight: muted
 *    card surfaces + two accents (purple brand for focus state, warm
 *    amber for the streak flame).
 *  - The chart uses shadcn's ChartContainer + Recharts <BarChart>, with
 *    rounded top corners and the "today" bar filled with the brand color
 *    so the eye jumps to the current session instantly.
 *  - A slim "Start a Pomodoro session" card at the bottom embeds the
 *    Pomodoro widget inline (not floating) so the dashboard is a one-stop
 *    focus cockpit even outside the PDF reader.
 */

import { useMemo } from "react"
import { ArrowLeft, Flame, Gauge, Timer, TrendingUp } from "lucide-react"
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Cell,
} from "recharts"
import { cn } from "@/lib/utils"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import { PomodoroWidget } from "./pomodoro-widget"
import type { FocusStats } from "@/types/pdf"

interface FocusDashboardProps {
  stats: FocusStats
  onBack: () => void
}

const CHART_CONFIG = {
  minutes: {
    label: "Minutes",
    color: "var(--sidebar-brand)",
  },
} satisfies ChartConfig

export function FocusDashboard({ stats, onBack }: FocusDashboardProps) {
  const peak = useMemo(
    () => stats.weeklyMinutes.reduce((m, d) => Math.max(m, d.minutes), 0),
    [stats.weeklyMinutes]
  )
  const weeklyTotal = useMemo(
    () => stats.weeklyMinutes.reduce((acc, d) => acc + d.minutes, 0),
    [stats.weeklyMinutes]
  )
  const weeklyAvg = Math.round(weeklyTotal / Math.max(1, stats.weeklyMinutes.length))

  return (
    <div className="px-8 pt-8 pb-20">
      {/* Title row */}
      <div className="flex items-start justify-between gap-4 mb-10">
        <div className="flex items-baseline gap-3">
          <button
            type="button"
            onClick={onBack}
            className={cn(
              "mr-1 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full",
              "text-xs font-medium text-muted-foreground",
              "bg-muted hover:bg-sidebar-hover hover:text-foreground",
              "transition-colors"
            )}
            aria-label="Back to home"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            Back
          </button>
          <h1 className="text-4xl md:text-5xl font-light tracking-tight text-foreground text-balance">
            Focus Mode
          </h1>
        </div>
        <span
          className={cn(
            "hidden md:inline-flex items-center gap-2 text-xs font-medium text-muted-foreground",
            "px-3 py-1.5 rounded-full bg-muted"
          )}
        >
          <Timer className="w-3.5 h-3.5" aria-hidden="true" />
          Habits, streak &amp; reading pace
        </span>
      </div>

      {/* Hero stats row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <StatCard
          icon={<Flame className="w-5 h-5 text-amber-500" />}
          label="Streak"
          value={`${stats.streakDays}`}
          suffix="days"
          hint="Keep it alive — read something today."
          accent="amber"
        />
        <StatCard
          icon={<Gauge className="w-5 h-5 text-[color:var(--sidebar-brand)]" />}
          label="Reading pace"
          value={`${stats.pagesPerHour}`}
          suffix="pages / hour"
          hint="Rolling 30-day average."
        />
        <StatCard
          icon={<TrendingUp className="w-5 h-5 text-[color:var(--vault-green)]" />}
          label="Today"
          value={`${stats.minutesToday}`}
          suffix="minutes read"
          hint={`Weekly avg: ${weeklyAvg} min / day`}
        />
      </div>

      {/* Weekly chart */}
      <section
        className={cn(
          "rounded-2xl border border-border bg-card p-6",
          "shadow-sm"
        )}
      >
        <header className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl font-medium text-foreground">
              Minutes read this week
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Tap a bar to see the full session breakdown (mock).
            </p>
          </div>
          <div className="text-right">
            <div className="text-2xl font-light tabular-nums text-foreground">
              {weeklyTotal}
              <span className="text-base text-muted-foreground ml-1">min</span>
            </div>
            <div className="text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
              total
            </div>
          </div>
        </header>

        <ChartContainer
          config={CHART_CONFIG}
          className="h-[240px] w-full"
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={stats.weeklyMinutes}
              margin={{ top: 10, right: 10, bottom: 0, left: -20 }}
              barCategoryGap="28%"
            >
              <CartesianGrid
                strokeDasharray="3 6"
                vertical={false}
                stroke="var(--border)"
                strokeOpacity={0.6}
              />
              <XAxis
                dataKey="label"
                tickLine={false}
                axisLine={false}
                tickMargin={12}
                tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                width={32}
                tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
              />
              <ChartTooltip
                cursor={{
                  fill: "var(--muted)",
                  opacity: 0.4,
                }}
                content={
                  <ChartTooltipContent
                    hideLabel={false}
                    formatter={(value) => `${value} min`}
                  />
                }
              />
              <Bar
                dataKey="minutes"
                radius={[8, 8, 0, 0]}
                maxBarSize={36}
              >
                {stats.weeklyMinutes.map((entry) => (
                  <Cell
                    key={entry.label}
                    fill={
                      entry.isToday
                        ? "var(--sidebar-brand)"
                        : entry.minutes === peak
                        ? "color-mix(in oklab, var(--sidebar-brand) 60%, var(--muted))"
                        : "var(--muted)"
                    }
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartContainer>
      </section>

      {/* Pomodoro — embedded (no `fixed` position). Done by wrapping the
          floating widget in a relative container so the `fixed` placement
          is ignored. We simply mount it without `fixed` via a wrapper
          styled absolutely inside a sizing box. */}
      <section
        className={cn(
          "mt-8 rounded-2xl border border-border bg-card p-6",
          "flex flex-col md:flex-row gap-6 items-start"
        )}
      >
        <div className="flex-1">
          <h2 className="text-xl font-medium text-foreground">
            Start a Pomodoro session
          </h2>
          <p className="text-sm text-muted-foreground mt-1 max-w-md">
            Short, timed focus blocks help you stay consistent without burning
            out. Flip on the lo-fi toggle to drown out ambient noise while you
            read.
          </p>
          <ul className="mt-5 space-y-2 text-sm text-muted-foreground">
            <FocusBullet>
              Default session: 25 min focus · 5 min break
            </FocusBullet>
            <FocusBullet>
              Pick up exactly where you left off in the reader.
            </FocusBullet>
            <FocusBullet>
              Ambient lo-fi / white noise toggle keeps you in the zone.
            </FocusBullet>
          </ul>
        </div>
        <div className="relative w-[272px] h-[360px] shrink-0">
          {/* The widget is `fixed` by default; inside the dashboard we
              pin it via an absolutely-positioned inner slot so the inline
              preview stays within the card. */}
          <InlinePomodoroShell />
        </div>
      </section>
    </div>
  )
}

/**
 * Inline wrapper — renders PomodoroWidget but overrides its fixed
 * placement with an absolute-positioned shell so it sits inside the
 * card without escaping to the viewport.
 */
function InlinePomodoroShell() {
  return (
    <div className="absolute inset-0">
      <PomodoroWidget floating={false} />
    </div>
  )
}

function StatCard({
  icon,
  label,
  value,
  suffix,
  hint,
  accent,
}: {
  icon: React.ReactNode
  label: string
  value: string
  suffix: string
  hint: string
  accent?: "amber"
}) {
  return (
    <article
      className={cn(
        "rounded-2xl border border-border bg-card p-5",
        "flex flex-col gap-3",
        accent === "amber" &&
          "bg-gradient-to-br from-card to-[color:var(--muted)]"
      )}
    >
      <div className="flex items-center gap-2 text-xs uppercase tracking-[0.14em] text-muted-foreground">
        <span
          className={cn(
            "flex items-center justify-center w-8 h-8 rounded-full",
            accent === "amber"
              ? "bg-amber-500/10"
              : "bg-muted"
          )}
        >
          {icon}
        </span>
        <span>{label}</span>
      </div>
      <div className="flex items-baseline gap-2">
        <span className="text-5xl font-light tabular-nums tracking-tight text-foreground">
          {value}
        </span>
        <span className="text-sm text-muted-foreground">{suffix}</span>
      </div>
      <p className="text-xs text-muted-foreground leading-relaxed">{hint}</p>
    </article>
  )
}

function FocusBullet({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-2">
      <span
        className="mt-1.5 w-1 h-1 rounded-full bg-[color:var(--sidebar-brand)] shrink-0"
        aria-hidden="true"
      />
      <span>{children}</span>
    </li>
  )
}
