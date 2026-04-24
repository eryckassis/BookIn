"use client"

import { cn } from "@/lib/utils"

interface IconTooltipProps {
  /**
   * Tooltip label shown to the right of the icon when `enabled` is true.
   * Rendered as plain text — keep it short (1–2 words).
   */
  label: string
  /**
   * Only renders the tooltip when true. Passing the sidebar's `isCollapsed`
   * flag flips the tooltip on/off as the panel animates between states.
   */
  enabled: boolean
  children: React.ReactNode
  className?: string
}

/**
 * IconTooltip
 *
 * Ultra-light CSS-only tooltip used by the collapsed sidebar. No portal,
 * no external dependency — just a `group` hover that fades/slides a floating
 * pill in from the right of the target.
 *
 * Theme-aware: both background and text reference the popover design tokens,
 * so Light Mode shows a white pill with dark text and Dark Mode shows a
 * near-black pill with light text without any extra conditional classes.
 *
 * Accessibility: the tooltip is mirrored as an `aria-label` on the wrapping
 * span so screen readers still announce the icon purpose even though the
 * visible tooltip is purely presentational.
 */
export function IconTooltip({
  label,
  enabled,
  children,
  className,
}: IconTooltipProps) {
  return (
    <span
      className={cn("relative group/tip inline-flex", className)}
      aria-label={enabled ? label : undefined}
    >
      {children}
      {enabled && (
        <span
          role="tooltip"
          className={cn(
            // Position to the right of the trigger, vertically centred.
            "pointer-events-none absolute top-1/2 left-full -translate-y-1/2",
            "ml-3 whitespace-nowrap",
            // Initial hidden state — fade + slight slide-in from the left.
            "opacity-0 -translate-x-1",
            "group-hover/tip:opacity-100 group-hover/tip:translate-x-0",
            "group-focus-within/tip:opacity-100 group-focus-within/tip:translate-x-0",
            "transition-[opacity,transform] duration-150 ease-out",
            // Visuals — reference popover tokens so theme swap is automatic.
            "px-2.5 py-1.5 rounded-md text-xs font-medium",
            "bg-popover text-popover-foreground",
            "border border-border shadow-lg shadow-black/10",
            // High z-index so the tooltip floats above sibling rail items.
            "z-50"
          )}
        >
          {label}
        </span>
      )}
    </span>
  )
}
