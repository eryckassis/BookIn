"use client"

/**
 * PomodoroProvider / usePomodoroContext
 *
 * Phase-18 — FIX A (Timer Restarting Bug).
 *
 * Before: `usePomodoro` was instantiated **inside** the `PomodoroWidget`
 * component, and the widget itself was mounted inside the PDFViewer
 * overlay. Whenever the user closed the viewer or navigated between SPA
 * pages, the widget tree unmounted → the hook tore down → the
 * `setInterval` was cleared and the countdown reset to 25:00.
 *
 * After: a single `usePomodoro` instance now lives on a React Context
 * mounted at the **root** of the app (see `app/page.tsx`). The widget
 * is itself rendered at root level and reads its state from the
 * context, so navigation never unmounts the timer. Components deeper
 * in the tree (e.g. Focus dashboard preview, Sidebar mini-badge) can
 * opt-in via `usePomodoroContext()` without spawning their own copy.
 *
 * Why a Context (and not Zustand)?
 *  - The Pomodoro state is exactly one object with a handful of
 *    actions — Context gives us O(1) "lifted" state without taking a
 *    hard dependency on a new library.
 *  - Our existing `useAppStore` pattern is Context-friendly; adding a
 *    second sibling provider keeps Single Responsibility intact (the
 *    store doesn't know about timers and the timer doesn't know about
 *    books).
 */

import { createContext, useContext, type ReactNode } from "react"
import { usePomodoro, type UsePomodoroReturn } from "@/hooks/use-pomodoro"

const PomodoroContext = createContext<UsePomodoroReturn | null>(null)

interface PomodoroProviderProps {
  children: ReactNode
}

/**
 * Mounts the single `usePomodoro` instance for the entire SPA. Must sit
 * high enough in the tree that navigation never unmounts it — in our
 * app that's the root page (`app/page.tsx`).
 */
export function PomodoroProvider({ children }: PomodoroProviderProps) {
  // Instantiated exactly once per app lifetime. Its interval + state
  // lives as long as the provider does, which is "forever" in practice
  // because the provider is above every route branch.
  const pomodoro = usePomodoro()
  return (
    <PomodoroContext.Provider value={pomodoro}>
      {children}
    </PomodoroContext.Provider>
  )
}

/**
 * Throws when called outside of a `<PomodoroProvider>` so developers
 * catch the mistake at the call site instead of getting a silent null.
 */
export function usePomodoroContext(): UsePomodoroReturn {
  const value = useContext(PomodoroContext)
  if (!value) {
    throw new Error(
      "usePomodoroContext must be called inside <PomodoroProvider>."
    )
  }
  return value
}
