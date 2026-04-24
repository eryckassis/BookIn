"use client"

/**
 * usePomodoro
 *
 * Self-contained Pomodoro timer state machine. Single responsibility —
 * manages counting down, phase transitions (focus ↔ break) and the
 * running flag. Kept in its own hook so both the PDF reader widget
 * (Phase-15) and any future standalone page can drive the same UI.
 *
 * The timer uses a single 1-second `setInterval` driven off a ref so
 * React re-renders only when the displayed seconds-left value changes —
 * avoiding the classic "re-register interval on every tick" bug.
 *
 * Mock behaviour:
 *  - Focus / break durations are user-configurable (seconds are exposed
 *    for tests but the UI thinks in minutes).
 *  - When a phase ends we flip to the other phase but DO NOT auto-start
 *    the next one — the user has to press play, which keeps the widget
 *    honest about breaks.
 */

import { useCallback, useEffect, useRef, useState } from "react"

export type PomodoroPhase = "focus" | "break"

export interface UsePomodoroOptions {
  initialFocusMinutes?: number
  initialBreakMinutes?: number
}

export interface UsePomodoroReturn {
  /** Current phase — drives label + color of the ring. */
  phase: PomodoroPhase
  /** Whether the countdown is actively ticking. */
  isRunning: boolean
  /** User-set durations, in minutes. Sliders/inputs bind to these. */
  focusMinutes: number
  breakMinutes: number
  /** Seconds remaining in the current phase — source of truth. */
  secondsLeft: number
  /** "MM:SS" representation for the big number in the widget. */
  display: string
  /** 0-1 progress fraction, used by the circular ring. */
  progress: number
  /** Controls. */
  start: () => void
  pause: () => void
  reset: () => void
  setFocusMinutes: (m: number) => void
  setBreakMinutes: (m: number) => void
  /**
   * Phase-16 — manual phase switch (tabs in the widget). Always stops
   * the running timer and primes the counter with the target phase's
   * configured duration so the user sees an honest starting state.
   */
  setPhase: (phase: PomodoroPhase) => void
}

const clampMinutes = (m: number) => Math.max(1, Math.min(120, Math.round(m)))

export function usePomodoro({
  initialFocusMinutes = 25,
  initialBreakMinutes = 5,
}: UsePomodoroOptions = {}): UsePomodoroReturn {
  const [focusMinutes, setFocusMinutesRaw] = useState(initialFocusMinutes)
  const [breakMinutes, setBreakMinutesRaw] = useState(initialBreakMinutes)
  const [phase, setPhaseRaw] = useState<PomodoroPhase>("focus")
  const [isRunning, setIsRunning] = useState(false)
  const [secondsLeft, setSecondsLeft] = useState(
    initialFocusMinutes * 60
  )

  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const totalSeconds =
    (phase === "focus" ? focusMinutes : breakMinutes) * 60
  const progress =
    totalSeconds > 0
      ? 1 - Math.max(0, Math.min(1, secondsLeft / totalSeconds))
      : 0

  const stopInterval = useCallback(() => {
    if (tickRef.current !== null) {
      clearInterval(tickRef.current)
      tickRef.current = null
    }
  }, [])

  /*
   * Tick effect — registers the interval when `isRunning` flips to true
   * and tears it down on pause/unmount. The countdown stops at zero and
   * the phase flips, but we deliberately don't auto-start the next
   * phase; the user has to acknowledge the transition with Play.
   */
  useEffect(() => {
    if (!isRunning) {
      stopInterval()
      return
    }
    tickRef.current = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          // Phase boundary — flip and prime the counter for the new phase.
          setIsRunning(false)
          setPhaseRaw((p) => {
            const next: PomodoroPhase = p === "focus" ? "break" : "focus"
            const nextSeconds =
              (next === "focus" ? focusMinutes : breakMinutes) * 60
            // Scheduling outside the setState return keeps React happy.
            queueMicrotask(() => setSecondsLeft(nextSeconds))
            return next
          })
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return stopInterval
  }, [isRunning, focusMinutes, breakMinutes, stopInterval])

  const start = useCallback(() => setIsRunning(true), [])
  const pause = useCallback(() => setIsRunning(false), [])

  /** Reset returns to the start of the CURRENT phase. */
  const reset = useCallback(() => {
    setIsRunning(false)
    setSecondsLeft((phase === "focus" ? focusMinutes : breakMinutes) * 60)
  }, [phase, focusMinutes, breakMinutes])

  /**
   * When the user edits durations while the timer is paused we sync the
   * visible countdown so they see the new number immediately. If the
   * timer is running we leave it alone — resetting mid-session would
   * be a hostile surprise.
   */
  const setFocusMinutes = useCallback(
    (m: number) => {
      const value = clampMinutes(m)
      setFocusMinutesRaw(value)
      if (!isRunning && phase === "focus") setSecondsLeft(value * 60)
    },
    [isRunning, phase]
  )
  const setBreakMinutes = useCallback(
    (m: number) => {
      const value = clampMinutes(m)
      setBreakMinutesRaw(value)
      if (!isRunning && phase === "break") setSecondsLeft(value * 60)
    },
    [isRunning, phase]
  )

  /**
   * Manual phase switch (Phase-16). Stops any running tick, flips to
   * the requested phase, and primes the counter with its duration —
   * so when the user taps "Break" they immediately see "5:00" rather
   * than the residual time from the focus session.
   */
  const setPhase = useCallback(
    (next: PomodoroPhase) => {
      if (next === phase) return
      setIsRunning(false)
      setPhaseRaw(next)
      setSecondsLeft(
        (next === "focus" ? focusMinutes : breakMinutes) * 60
      )
    },
    [phase, focusMinutes, breakMinutes]
  )

  const mm = Math.floor(secondsLeft / 60)
    .toString()
    .padStart(2, "0")
  const ss = (secondsLeft % 60).toString().padStart(2, "0")
  const display = `${mm}:${ss}`

  return {
    phase,
    isRunning,
    focusMinutes,
    breakMinutes,
    secondsLeft,
    display,
    progress,
    start,
    pause,
    reset,
    setFocusMinutes,
    setBreakMinutes,
    setPhase,
  }
}
