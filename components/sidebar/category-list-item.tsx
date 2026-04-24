"use client"

import { useMemo } from "react"
import { Lock } from "lucide-react"
import { useInViewOnce } from "@/hooks/use-in-view-once"
import { cn } from "@/lib/utils"
import type { Category } from "@/types/pdf"

interface CategoryListItemProps {
  category: Category
  active: boolean
  onSelect: (id: string) => void
  /**
   * Scroll container used as the IntersectionObserver `root`. Passing the
   * actual scroll area (rather than relying on the viewport default)
   * ensures items only reveal once they enter the visible part of the
   * internal sidebar list while the user scrolls through it.
   */
  scrollRoot: Element | null
}

/**
 * CategoryListItem
 *
 * Renders one row in the sidebar category list. Uses `useInViewOnce` with
 * the list's scroll container as the observer root so the item stays in
 * its "pending" state (translated + transparent) until it first
 * intersects the visible viewport inside the sidebar — then it smoothly
 * reveals. Keeps rendering cheap for long lists and makes scroll feel
 * alive.
 */
export function CategoryListItem({
  category,
  active,
  onSelect,
  scrollRoot,
}: CategoryListItemProps) {
  const options = useMemo<IntersectionObserverInit>(
    () => ({
      root: scrollRoot,
      rootMargin: "0px",
      threshold: 0.15,
    }),
    [scrollRoot]
  )

  const { ref, inView } = useInViewOnce<HTMLLIElement>(options)

  return (
    <li
      ref={ref}
      className={cn(
        "transition-[opacity,transform] duration-500 ease-out will-change-transform",
        inView
          ? "opacity-100 translate-y-0"
          : "opacity-0 translate-y-2 pointer-events-none"
      )}
    >
      <button
        type="button"
        disabled={category.locked}
        onClick={() => !category.locked && onSelect(category.id)}
        className={cn(
          "w-full flex items-center gap-3 px-3 py-2 rounded-lg",
          "transition-colors",
          active
            ? "bg-sidebar-active"
            : "hover:bg-sidebar-hover",
          // When count is 0 the category is genuinely empty — fade it out
          // meaningfully and disable pointer feedback so it reads as locked.
          category.locked &&
            "opacity-55 cursor-not-allowed hover:bg-transparent"
        )}
      >
        <span className="text-xs text-sidebar-muted w-5 text-right tabular-nums shrink-0">
          {category.count}
        </span>
        <span className="text-sm text-left flex-1 truncate text-sidebar-foreground/90">
          {category.name}
        </span>
        {category.locked && (
          <Lock
            className="w-3.5 h-3.5 text-sidebar-muted shrink-0"
            aria-hidden="true"
          />
        )}
      </button>
    </li>
  )
}
