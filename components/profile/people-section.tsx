"use client"

import { useState, useMemo } from "react"
import { Camera, UserRound } from "lucide-react"
import { useInViewOnce } from "@/hooks/use-in-view-once"
import { cn } from "@/lib/utils"
import type { Person } from "@/types/pdf"

interface PeopleSectionProps {
  title: string
  people: Person[]
  /**
   * Threshold at which the "Show all" button appears. Defaults to 10
   * following the Phase-7 spec — sections below this count render every
   * item and hide the toggle entirely.
   */
  showAllThreshold?: number
  /**
   * Optional callback invoked when the user clicks the camera overlay on a
   * tile. When omitted the overlay is hidden entirely (read-only mode).
   */
  onEditAvatar?: (person: Person) => void
}

/**
 * INITIAL_VISIBLE_COUNT
 *
 * Hard cap on how many avatars render in the "collapsed" state. Chosen to
 * roughly match the widest breakpoint grid (8 columns at lg) plus a small
 * buffer so the row always looks balanced. The bug this fixes: the previous
 * implementation rendered every avatar in a single flex row with
 * `overflow-x-auto`, which leaked past the page container whenever a
 * sibling layout clipped the scrollbar — producing an accidental body-level
 * horizontal scroll. A bounded grid eliminates the overflow outright.
 */
const INITIAL_VISIBLE_COUNT = 8

/**
 * PeopleSection
 *
 * Responsive grid of circular avatar tiles used for both Followers and
 * Following on the profile view.
 *
 * Phase-8 changes:
 *   1. Overflow fix. Switched from `flex + overflow-x-auto` to a CSS grid
 *      that wraps naturally. The grid starts at 3 columns on mobile and
 *      expands up to 8 on large screens — no horizontal scrollbar, ever.
 *   2. Slice-then-expand. Only the first `INITIAL_VISIBLE_COUNT` avatars
 *      render up front. Clicking "Show all" reveals the rest in additional
 *      grid rows instead of extending the single-line row past the viewport.
 *   3. Edit avatar. When `onEditAvatar` is provided each tile surfaces a
 *      hover-state camera overlay that forwards the Person up to the page
 *      level, where the shared `EditPersonAvatarModal` handles the crop.
 *
 * Performance notes:
 *   - The section itself fades/slides in once via IntersectionObserver.
 *   - Every tile is individually observed so scrolling only paints what is
 *     actually visible. Expanding "Show all" therefore does not trigger a
 *     heavy synchronous render — new tiles enter the viewport progressively.
 */
export function PeopleSection({
  title,
  people,
  showAllThreshold = 10,
  onEditAvatar,
}: PeopleSectionProps) {
  const { ref, inView } = useInViewOnce<HTMLElement>({
    rootMargin: "0px 0px -10% 0px",
    threshold: 0.05,
  })

  const [expanded, setExpanded] = useState(false)

  // Derived: which slice of `people` is actually rendered right now.
  // Memoised so the child list prop is referentially stable between
  // renders that don't change the underlying state.
  const visiblePeople = useMemo(() => {
    if (people.length <= INITIAL_VISIBLE_COUNT) return people
    return expanded ? people : people.slice(0, INITIAL_VISIBLE_COUNT)
  }, [people, expanded])

  if (people.length === 0) return null

  // "Show all" is only meaningful when the list exceeds the threshold AND
  // there are still hidden items. Once expanded we flip the label to "Show
  // less" so the toggle remains useful.
  const canToggle =
    people.length >= showAllThreshold && people.length > INITIAL_VISIBLE_COUNT

  return (
    <section
      ref={ref}
      aria-labelledby={`people-${title.toLowerCase()}-heading`}
      className={cn(
        "mt-12 transition-[opacity,transform] duration-700 ease-out",
        inView
          ? "opacity-100 translate-y-0"
          : "opacity-0 translate-y-6"
      )}
    >
      <header className="flex items-start justify-between gap-4 mb-5">
        <h2
          id={`people-${title.toLowerCase()}-heading`}
          className="text-2xl md:text-[1.75rem] font-bold tracking-tight text-foreground"
        >
          {title}
        </h2>

        {canToggle && (
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className={cn(
              "text-xs font-semibold uppercase tracking-wide shrink-0",
              "text-muted-foreground hover:text-foreground transition-colors"
            )}
            aria-expanded={expanded}
          >
            {expanded ? "Show less" : "Show all"}
          </button>
        )}
      </header>

      {/* Responsive grid — the number of columns scales with the viewport
          so avatars always fill the available width without overflowing.
          `min-w-0` on grid items is not needed here because every tile is
          already a fixed-size circle; however we still clamp the tile
          width via `w-full` so narrow screens shrink the circle down
          gracefully instead of overflowing horizontally. */}
      <ul
        className={cn(
          "grid gap-x-4 gap-y-6",
          "grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8"
        )}
      >
        {visiblePeople.map((person, index) => (
          <PersonTile
            key={person.id}
            person={person}
            index={index}
            onEdit={onEditAvatar}
          />
        ))}
      </ul>
    </section>
  )
}

/* -------------------------------------------------------------------------- */
/*                              Internal helpers                              */
/* -------------------------------------------------------------------------- */

interface PersonTileProps {
  person: Person
  index: number
  onEdit?: (person: Person) => void
}

function PersonTile({ person, index, onEdit }: PersonTileProps) {
  const { ref, inView } = useInViewOnce<HTMLLIElement>({
    rootMargin: "0px 0px -5% 0px",
    threshold: 0.05,
  })

  const isEditable = typeof onEdit === "function"

  return (
    <li
      ref={ref}
      className={cn(
        "flex flex-col items-start",
        "transition-[opacity,transform] duration-500 ease-out",
        inView ? "opacity-100 translate-y-0" : "opacity-0 translate-y-3"
      )}
      style={{
        // Cap the staggered delay at 10 * 30ms = 300ms so late-row tiles
        // don't feel sluggish after expanding a long list.
        transitionDelay: inView ? `${Math.min(index, 10) * 30}ms` : "0ms",
      }}
    >
      {/* Avatar wrapper — the actual clickable target when onEdit is set.
          Falls back to a plain span when the list is read-only. */}
      {isEditable ? (
        <button
          type="button"
          onClick={() => onEdit?.(person)}
          aria-label={`Edit avatar for ${person.name}`}
          className={cn(
            "group relative w-full aspect-square rounded-full overflow-hidden",
            "bg-muted flex items-center justify-center",
            "border border-border/40",
            "transition-transform duration-200",
            "hover:scale-[1.02] focus-visible:scale-[1.02]",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          )}
        >
          <AvatarContent person={person} />

          {/* Hover/focus overlay — darkens the tile and surfaces a camera
              glyph to signal the click-to-edit affordance. Hidden from
              screen readers because the button already carries an
              aria-label with the same intent. */}
          <span
            aria-hidden="true"
            className={cn(
              "absolute inset-0 flex items-center justify-center",
              "bg-background/60 backdrop-blur-[1px]",
              "opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100",
              "transition-opacity duration-200"
            )}
          >
            <span className="flex items-center justify-center w-10 h-10 rounded-full bg-foreground text-background">
              <Camera className="w-4 h-4" />
            </span>
          </span>
        </button>
      ) : (
        <span
          className={cn(
            "relative w-full aspect-square rounded-full overflow-hidden",
            "bg-muted flex items-center justify-center",
            "border border-border/40"
          )}
        >
          <AvatarContent person={person} />
        </span>
      )}

      <p className="mt-3 text-sm md:text-base font-semibold text-foreground truncate w-full">
        {person.name}
      </p>
      <p className="text-xs text-muted-foreground mt-0.5 truncate w-full">
        {person.role}
      </p>
    </li>
  )
}

/**
 * AvatarContent
 *
 * Renders the image when present, otherwise the generic user glyph.
 * Split out so the editable and read-only branches above share the
 * exact same visual without duplicating markup.
 */
function AvatarContent({ person }: { person: Person }) {
  if (person.avatarUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={person.avatarUrl}
        alt=""
        loading="lazy"
        decoding="async"
        className="w-full h-full object-cover"
        draggable={false}
      />
    )
  }
  return (
    <UserRound
      className="w-10 h-10 md:w-12 md:h-12 text-muted-foreground/70"
      aria-hidden="true"
    />
  )
}
