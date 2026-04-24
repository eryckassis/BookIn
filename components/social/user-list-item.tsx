"use client"

import { UserRound } from "lucide-react"
import { useInViewOnce } from "@/hooks/use-in-view-once"
import { cn } from "@/lib/utils"
import type { MockUser } from "@/types/pdf"

interface UserListItemProps {
  user: MockUser
  /** Toggles follow/unfollow — counter math is handled in the store. */
  onToggleFollow: (id: string) => void
  /** Opens the public profile view for this user. */
  onSelect?: (id: string) => void
  /**
   * Optional stagger index used when the item is rendered inside a list
   * that wants a cascading entrance animation.
   */
  index?: number
}

/**
 * UserListItem
 *
 * Shared row used by both the search dropdown and any other place we need
 * to render "user + follow action" (kept separate so we don't duplicate
 * styling and so the a11y semantics — row-as-button, not button-in-row —
 * remain consistent).
 *
 * IntersectionObserver: the avatar image only starts loading once the row
 * enters the viewport. Combined with the dropdown's own overflow container
 * this keeps long result lists cheap even before the user scrolls.
 */
export function UserListItem({
  user,
  onToggleFollow,
  onSelect,
  index = 0,
}: UserListItemProps) {
  const { ref, inView } = useInViewOnce<HTMLLIElement>({
    rootMargin: "0px 0px 0px 0px",
    threshold: 0.01,
  })

  return (
    <li
      ref={ref}
      className={cn(
        "flex items-center gap-3 px-3 py-2 rounded-lg",
        "hover:bg-sidebar-hover/60 transition-all duration-300 ease-out",
        inView ? "opacity-100 translate-y-0" : "opacity-0 translate-y-1"
      )}
      style={{
        transitionDelay: inView ? `${Math.min(index, 8) * 25}ms` : "0ms",
      }}
    >
      {/* Clickable label → opens public profile */}
      <button
        type="button"
        onClick={() => onSelect?.(user.id)}
        className={cn(
          "flex flex-1 min-w-0 items-center gap-3 text-left",
          "focus:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-lg"
        )}
      >
        <span
          className={cn(
            "shrink-0 w-10 h-10 rounded-full overflow-hidden",
            "bg-muted flex items-center justify-center",
            "border border-border/40"
          )}
        >
          {user.avatarUrl && inView ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={user.avatarUrl || "/placeholder.svg"}
              alt=""
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover"
              draggable={false}
            />
          ) : (
            <UserRound
              className="w-5 h-5 text-muted-foreground/70"
              aria-hidden="true"
            />
          )}
        </span>

        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-foreground truncate">
            {user.name}
          </p>
          <p className="text-xs text-muted-foreground truncate">Profile</p>
        </div>
      </button>

      {/* Follow / Unfollow action — pill style matching the Spotify ref.
          Click is isolated from the row button so toggling follow doesn't
          also navigate to the profile. */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation()
          onToggleFollow(user.id)
        }}
        aria-pressed={user.isFollowing}
        aria-label={
          user.isFollowing ? `Unfollow ${user.name}` : `Follow ${user.name}`
        }
        className={cn(
          "shrink-0 px-4 py-1.5 rounded-full text-xs font-semibold",
          "border transition-colors",
          user.isFollowing
            ? "border-border text-foreground hover:border-foreground/60"
            : "border-foreground bg-foreground text-background hover:opacity-90"
        )}
      >
        {user.isFollowing ? "Unfollow" : "Follow"}
      </button>
    </li>
  )
}
