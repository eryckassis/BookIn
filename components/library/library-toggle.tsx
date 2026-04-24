"use client"

import { cn } from "@/lib/utils"

export type LibraryHubTab = "library" | "recommendations"

interface LibraryToggleProps {
  value: LibraryHubTab
  onChange: (tab: LibraryHubTab) => void
}

/**
 * LibraryToggle
 *
 * The pill-style "For Individuals / For Teams" toggle adapted for our
 * domain — swaps between the main Biblioteca hub and the personalised
 * Recommendations screen. Pure presentational: the parent owns state.
 *
 * Design notes
 *  - Active segment fills with the purple brand pill (same hue as the
 *    sidebar asterisk) with white text; inactive segment shows muted
 *    foreground on a subtle neutral chip.
 *  - The two segments overlap slightly (negative margin on the right
 *    button) so the focused state never cuts an outline through a
 *    sibling, matching the reference screenshot.
 */
export function LibraryToggle({ value, onChange }: LibraryToggleProps) {
  return (
    <div
      role="tablist"
      aria-label="Biblioteca view"
      className={cn(
        "inline-flex items-center p-1 rounded-full",
        "bg-muted/60 border border-border"
      )}
    >
      <SegmentButton
        active={value === "library"}
        onClick={() => onChange("library")}
        label="Biblioteca"
      />
      <SegmentButton
        active={value === "recommendations"}
        onClick={() => onChange("recommendations")}
        label="Recomendações para Você"
      />
    </div>
  )
}

function SegmentButton({
  active,
  onClick,
  label,
}: {
  active: boolean
  onClick: () => void
  label: string
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={cn(
        "px-5 py-2 rounded-full text-sm font-medium transition-colors",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        active
          ? "bg-[var(--sidebar-brand)] text-white shadow-sm"
          : "text-muted-foreground hover:text-foreground"
      )}
    >
      {label}
    </button>
  )
}
