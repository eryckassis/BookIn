"use client"

import { ArrowLeft } from "lucide-react"
import { cn } from "@/lib/utils"

interface BackButtonProps {
  /**
   * Fires when the user clicks (or hits Enter / Space on) the button.
   * In our SPA this is always `store.goHome` or a sibling route setter
   * from `useAppStore`; we keep the wiring here agnostic so the same
   * primitive can be reused for "back to clubs", "back to library", etc.
   */
  onClick: () => void
  /**
   * Optional visible label rendered next to the arrow. When omitted we
   * still set `aria-label="Voltar"` so screen-reader users get context.
   */
  label?: string
  /** Override aria-label for more specific destinations ("Voltar ao Vault"). */
  ariaLabel?: string
  /** Extra classes appended *after* ours so callers can tune positioning. */
  className?: string
}

/**
 * BackButton — Phase-19 UX fix.
 *
 * Reusable top-left "Voltar" control mounted on every sub-page that
 * doesn't already own a breadcrumb of its own (Settings, Insights,
 * Focus, Clubs hub, Club Room, Library sub-views). Visual language
 * matches the rest of the minimalist dark UI: a pill-shaped outlined
 * button with only an icon by default, label showing on `md:` and up.
 *
 * Accessibility:
 *   - Always carries an `aria-label`, defaulting to "Voltar" (pt-BR).
 *   - Renders as a real `<button>` so it's focusable + keyboardable.
 *   - The arrow icon is `aria-hidden` because the label already carries
 *     the semantics.
 */
export function BackButton({
  onClick,
  label = "Voltar",
  ariaLabel,
  className,
}: BackButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel ?? label}
      className={cn(
        "inline-flex items-center gap-2",
        // Slightly denser on mobile so it doesn't fight the page title.
        "h-9 pl-2 pr-3 md:pl-3 md:pr-4 rounded-full",
        "border border-border bg-card/60 text-foreground",
        "hover:bg-muted hover:border-foreground/40 transition-colors",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--sidebar-brand)]",
        className
      )}
    >
      <ArrowLeft className="w-4 h-4" aria-hidden="true" />
      {/* The label is hidden on very narrow viewports so the control
          still fits next to page titles on mobile; the aria-label
          keeps it accessible everywhere. */}
      <span className="hidden sm:inline text-sm font-medium">{label}</span>
    </button>
  )
}
