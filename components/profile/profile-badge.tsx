"use client"

import { cn } from "@/lib/utils"
import type { UserProfile } from "@/types/pdf"

/**
 * deriveInitials
 *
 * Pulls 1–2 letters out of a display name for the avatar fallback.
 * Pure function, no side effects — kept outside the component so it
 * can be reused by ProfileView without re-implementing the rule.
 */
export function deriveInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return "?"
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

interface ProfileBadgeProps {
  profile: UserProfile
  onClick?: () => void
  isActive?: boolean
  size?: "sm" | "md" | "lg"
  /** When true renders a plain element (no button semantics). */
  asDisplay?: boolean
  className?: string
}

const SIZE_MAP = {
  sm: "w-9 h-9 text-[11px]",
  md: "w-12 h-12 text-sm",
  lg: "w-28 h-28 text-2xl md:w-32 md:h-32 md:text-3xl",
} as const

/**
 * ProfileBadge
 *
 * Circular avatar chip. Renders the uploaded image (including animated GIFs
 * straight from the user's upload) or falls back to the user's initials on a
 * muted background. Used both in the sticky header (sm) and on the profile
 * view (lg) — a single component with a size prop keeps the visual language
 * consistent across the SPA.
 */
export function ProfileBadge({
  profile,
  onClick,
  isActive = false,
  size = "sm",
  asDisplay = false,
  className,
}: ProfileBadgeProps) {
  const hasImage = !!profile.avatarUrl
  const initials = deriveInitials(profile.name)

  const base = cn(
    "relative shrink-0 rounded-full overflow-hidden",
    "flex items-center justify-center font-semibold uppercase",
    "bg-muted text-foreground",
    "border border-border/60",
    SIZE_MAP[size],
    !asDisplay && "transition-all",
    !asDisplay &&
      (isActive
        ? "ring-2 ring-accent ring-offset-2 ring-offset-background"
        : "hover:border-foreground/40 hover:opacity-90"),
    className
  )

  const content = hasImage ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={profile.avatarUrl}
      alt={profile.name}
      className="w-full h-full object-cover"
      draggable={false}
    />
  ) : (
    <span aria-hidden="true">{initials}</span>
  )

  if (asDisplay || !onClick) {
    return (
      <div className={base} role="img" aria-label={profile.name}>
        {content}
      </div>
    )
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Open profile for ${profile.name}`}
      aria-pressed={isActive}
      className={base}
    >
      {content}
    </button>
  )
}
