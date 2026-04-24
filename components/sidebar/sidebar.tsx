"use client"

import { useCallback, useRef, useState } from "react"
import {
  Asterisk,
  CalendarDays,
  CircleDot,
  Library,
  PencilRuler,
  Lock,
  ChevronRight,
  ChevronLeft,
  Network,
  Timer,
  Users,
  Sparkles,
} from "lucide-react"
import { gsap } from "gsap"
import { useGSAP } from "@gsap/react"
import { CoffeeIcon } from "@/components/icons/coffee-icon"
import { MoonIcon } from "@/components/icons/moon-icon"
import { SunIcon } from "@/components/icons/sun-icon"
import { CategoryListItem } from "@/components/sidebar/category-list-item"
import { IconTooltip } from "@/components/sidebar/icon-tooltip"
import { useLenis } from "@/hooks/use-lenis"
import { cn } from "@/lib/utils"
import type { Category } from "@/types/pdf"

interface SidebarProps {
  isCollapsed: boolean
  onToggleCollapse: () => void
  isDarkMode: boolean
  onToggleDarkMode: () => void
  categories: Category[]
  activeCategory: string
  onCategorySelect: (id: string) => void
  freeCount: number
  /**
   * Phase-11 — opens the "Buy me a coffee" modal. Wired to the footer
   * button that used to open "Unlock the Vault"; the icon + label were
   * both swapped over per the phase-11 spec.
   */
  onOpenCoffee: () => void
  /**
   * Phase-19 — UX fix. When the user clicks the brand header (logo
   * asterisk + "OSMO" wordmark) we route them straight to the home
   * / Biblioteca dashboard. Optional: if not provided, the header
   * renders as a passive element (matches pre-phase-19 behaviour).
   */
  onLogoClick?: () => void
}

// Collapsed/expanded widths are referenced in multiple places (CSS + GSAP),
// so we centralise them here to stay DRY.
const COLLAPSED_WIDTH = "4rem"
const EXPANDED_WIDTH = "18rem"

/**
 * Sidebar
 *
 * Phase 7 refinements:
 *
 *  1. Bugfix — collapsed footer icons now stay dead-centre.
 *     The previous layout left a `gap-*` value between the icon span and a
 *     zero-width label span, which offset the icon by the gap amount. We
 *     now drop the gap entirely in the collapsed state by swapping to a
 *     single-child `justify-center` layout, and mount the label only when
 *     expanded. Same fix applied to Dark-mode toggle + Unlock button.
 *
 *  2. Light Mode support.
 *     All colour decisions read from CSS tokens (`--sidebar-*`, `--sidebar-brand`)
 *     which are redefined under `.dark`. The brand asterisk uses the purple
 *     `text-sidebar-brand`, the muted icons and counts use `text-sidebar-muted`
 *     (#817F7F in light mode) and backgrounds flow from `bg-sidebar-bg`.
 *     The root `<aside>` carries `theme-transition` so colour changes ease.
 *
 *  3. Tooltips on collapsed.
 *     Each rail icon is wrapped in `<IconTooltip enabled={isCollapsed} />`
 *     so hovering the closed panel reveals labels pinned to the right. The
 *     tooltip respects the active theme via popover tokens.
 */
export function Sidebar({
  isCollapsed,
  onToggleCollapse,
  isDarkMode,
  onToggleDarkMode,
  categories,
  activeCategory,
  onCategorySelect,
  freeCount,
  onOpenCoffee,
  onLogoClick,
}: SidebarProps) {
  const asideRef = useRef<HTMLElement | null>(null)
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const middleSectionRef = useRef<HTMLDivElement | null>(null)
  const listScrollRef = useRef<HTMLDivElement | null>(null)
  const hasMountedRef = useRef(false)

  const [isHovered, setIsHovered] = useState(false)
  // State-mirrored ref so the list items re-render once the scroll
  // container mounts, giving IntersectionObserver a valid `root`.
  const [listScrollNode, setListScrollNode] = useState<HTMLDivElement | null>(
    null
  )
  const setListScrollRef = useCallback((node: HTMLDivElement | null) => {
    listScrollRef.current = node
    setListScrollNode(node)
  }, [])

  // Locally-scoped Lenis on the category list so internal scrolling feels
  // silky without hijacking the main page scroll.
  useLenis(listScrollRef as React.RefObject<HTMLElement>)

  /*
   * Phase-14 → 15 rail:
   *   - "library"   — Virtual Library hub (Phase 14)
   *   - "whiteboard"— Study Whiteboard / Excalidraw (Phase 14)
   *   - "focus"     — Focus Mode dashboard (Phase 15, replaces "easings")
   *   - "clubs"     — Book Clubs hub (Phase 15)
   * All four are fully navigable; the old placeholder "easings" slot
   * has been retired along with its locked state.
   */
  /*
   * Phase-18 — "insights" joins the rail. It lives at the bottom of
   * the list so the discovery trio (Library / Whiteboard / Focus /
   * Clubs) stays visually grouped and the new flashcard vault reads as
   * a distinct, always-accessible tool.
   */
  const railIds = [
    "library",
    "whiteboard",
    "focus",
    "clubs",
    "insights",
    /* Phase-22 — Productivity Suite (Smart Calendar + Routines). */
    "planner",
    /* Phase-25 — ConectIn: Obsidian-style PKM vault. */
    "conectin",
  ] as const
  const scrollableCategories = categories.filter(
    (c) => !(railIds as readonly string[]).includes(c.id)
  )
  const bottomCategoryMap = new Map(
    categories
      .filter((c) => (railIds as readonly string[]).includes(c.id))
      .map((c) => [c.id, c])
  )

  // ---------------------------------------------------------------------
  // GSAP: expand / collapse choreography
  // Same timeline as before — kept intact to preserve the polished motion.
  // ---------------------------------------------------------------------
  useGSAP(
    () => {
      const aside = asideRef.current
      const middle = middleSectionRef.current
      const list = listScrollRef.current
      if (!aside || !middle || !list) return

      if (!hasMountedRef.current) {
        hasMountedRef.current = true
        if (isCollapsed) {
          gsap.set(aside, { width: COLLAPSED_WIDTH })
          gsap.set(middle, { height: 0, autoAlpha: 0 })
          gsap.set(list, { autoAlpha: 0 })
        } else {
          gsap.set(aside, { width: EXPANDED_WIDTH })
          gsap.set(middle, { height: "auto", autoAlpha: 1 })
          gsap.set(list, { autoAlpha: 1 })
        }
        return
      }

      const tl = gsap.timeline()

      if (isCollapsed) {
        tl.to(list, { autoAlpha: 0, duration: 0.15, ease: "power1.out" }, 0)
          .to(
            middle,
            { height: 0, autoAlpha: 0, duration: 0.4, ease: "power3.inOut" },
            0.08
          )
          .to(
            aside,
            { width: COLLAPSED_WIDTH, duration: 0.45, ease: "power3.inOut" },
            0.08
          )
      } else {
        tl.to(
          aside,
          { width: EXPANDED_WIDTH, duration: 0.45, ease: "power3.inOut" },
          0
        )
          .to(
            middle,
            {
              height: "auto",
              autoAlpha: 1,
              duration: 0.4,
              ease: "power2.out",
            },
            0.05
          )
          .fromTo(
            list,
            { autoAlpha: 0 },
            { autoAlpha: 1, duration: 0.3, ease: "power2.out" },
            0.25
          )
      }
    },
    { dependencies: [isCollapsed], scope: asideRef }
  )

  useGSAP(
    () => {
      if (!triggerRef.current) return
      if (isHovered) {
        gsap.to(triggerRef.current, {
          autoAlpha: 1,
          x: 0,
          duration: 0.22,
          ease: "power2.out",
        })
      } else {
        gsap.to(triggerRef.current, {
          autoAlpha: 0,
          x: -6,
          duration: 0.18,
          ease: "power2.in",
        })
      }
    },
    { dependencies: [isHovered], scope: asideRef }
  )

  // Utility: label fade — `max-w-0` guarantees collapsed labels take no
  // layout space, and `whitespace-nowrap overflow-hidden` prevents any
  // mid-animation wrapping.
  const labelFade = cn(
    "transition-all duration-200 ease-out whitespace-nowrap overflow-hidden",
    isCollapsed
      ? "max-w-0 opacity-0 -translate-x-1 pointer-events-none"
      : "max-w-[220px] opacity-100 translate-x-0 delay-150"
  )

  return (
    <aside
      ref={asideRef}
      aria-label="Primary"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={cn(
        "group/aside z-40 shrink-0 flex flex-col theme-transition",
        /*
         * Phase-9: switched from `relative` to `sticky top-4 self-start`.
         * Scrolling now happens at the document level, so the sidebar
         * must pin itself to the top of the viewport while the main
         * content scrolls past it. `self-start` prevents the sidebar
         * from being stretched by the flex parent (which would break
         * sticky positioning).
         */
        "sticky top-4 self-start",
        // Floating pill card — margin from viewport edges + full border + rounded
        "m-4 h-[calc(100vh-2rem)] rounded-3xl",
        "bg-sidebar-bg text-sidebar-foreground",
        "border border-sidebar-border",
        "shadow-xl shadow-black/20"
      )}
      style={{ width: COLLAPSED_WIDTH }}
    >
      {/* Floating hover trigger ----------------------------------------- */}
      <button
        ref={triggerRef}
        type="button"
        onClick={onToggleCollapse}
        aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
        aria-expanded={!isCollapsed}
        className={cn(
          "absolute top-4 -right-3 z-50",
          "w-6 h-8 rounded-md",
          "bg-sidebar-bg border border-sidebar-border",
          "text-sidebar-muted hover:text-sidebar-foreground",
          "flex items-center justify-center",
          "shadow-lg shadow-black/30"
        )}
        style={{ opacity: 0, visibility: "hidden" }}
      >
        {isCollapsed ? (
          <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
        ) : (
          <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
        )}
      </button>

      {/* Brand header ----------------------------------------------------
          Phase-19 — the whole brand row is now an interactive button that
          routes the user back to the Biblioteca (home) dashboard. We
          ditched the semantic `<header>` wrapper because it can't be a
          clickable target without breaking accessibility; the containing
          `<aside role="complementary">` already carries the banner
          semantics for the sidebar.

          When `onLogoClick` is omitted (embedded contexts) we fall back
          to a presentational span so we don't produce a dead button. */}
      {onLogoClick ? (
        <button
          type="button"
          onClick={onLogoClick}
          aria-label="Ir para a Biblioteca"
          title="Ir para a Biblioteca"
          className={cn(
            "flex items-center h-16 shrink-0 relative overflow-hidden w-full",
            "text-left rounded-none cursor-pointer",
            "hover:bg-sidebar-hover/40 active:bg-sidebar-hover/60",
            "transition-colors",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-brand focus-visible:ring-inset",
            isCollapsed ? "px-0 justify-center" : "px-4 justify-between"
          )}
        >
          <span
            className={cn(
              labelFade,
              "text-xl font-extrabold tracking-[0.18em] text-sidebar-foreground"
            )}
            aria-hidden={isCollapsed}
          >
            OSMO
          </span>
          <span
            className="flex items-center justify-center shrink-0 w-10 h-10 text-sidebar-brand"
            aria-hidden="true"
          >
            <Asterisk className="w-5 h-5" />
          </span>
        </button>
      ) : (
        <header
          className={cn(
            "flex items-center h-16 shrink-0 relative overflow-hidden",
            isCollapsed ? "px-0 justify-center" : "px-4 justify-between"
          )}
        >
          <span
            className={cn(
              labelFade,
              "text-xl font-extrabold tracking-[0.18em] text-sidebar-foreground"
            )}
            aria-hidden={isCollapsed}
          >
            OSMO
          </span>
          <span
            className="flex items-center justify-center shrink-0 w-10 h-10 text-sidebar-brand"
            aria-hidden="true"
          >
            <Asterisk className="w-5 h-5" />
          </span>
        </header>
      )}

      {/* Body ----------------------------------------------------------- */}
      <nav
        className={cn(
          "flex-1 flex flex-col min-h-0 overflow-hidden",
          isCollapsed ? "px-2" : "px-3"
        )}
      >
        {/* Rail #1 — The Vault (persistent in both states) */}
        <RailRow
          collapsed={isCollapsed}
          active={activeCategory === "vault"}
          onClick={() => onCategorySelect("vault")}
          tooltip="The Vault"
          icon={
            <span
              className={cn(
                "flex items-center justify-center w-6 h-6 rounded",
                "border border-red-500/60 text-red-500"
              )}
            >
              <CircleDot className="w-3.5 h-3.5" />
            </span>
          }
          label={<span className="text-sm font-medium">The Vault</span>}
        />

        {/* Middle section (expanded-only, GSAP animated height/opacity) */}
        <div
          ref={middleSectionRef}
          className={cn(
            "overflow-hidden",
            !hasMountedRef.current && isCollapsed && "h-0 opacity-0 invisible"
          )}
          aria-hidden={isCollapsed}
        >
          {/* Free for you badge */}
          <button
            type="button"
            onClick={() => onCategorySelect("free")}
            className={cn(
              "w-full flex items-center gap-2 px-3 py-2 mt-1 rounded-lg transition-colors",
              activeCategory === "free"
                ? "bg-sidebar-active"
                : "hover:bg-sidebar-hover"
            )}
          >
            <span className="text-xs font-semibold text-sidebar-muted bg-black/10 dark:bg-black/30 px-2 py-0.5 rounded-full">
              {freeCount}
            </span>
            <span className="text-sm font-medium">Free</span>
            <span className="text-red-500 font-handwritten text-lg -ml-0.5">
              for you!
            </span>
          </button>

          <div className="border-t border-sidebar-border my-3" />

          {/* Category list with local Lenis + IntersectionObserver items */}
          <div
            ref={setListScrollRef}
            className="max-h-[38vh] overflow-y-auto scrollbar-hide"
          >
            <ul className="flex flex-col gap-0.5 pb-2">
              {scrollableCategories.map((category) => (
                <CategoryListItem
                  key={category.id}
                  category={category}
                  active={activeCategory === category.id}
                  onSelect={onCategorySelect}
                  scrollRoot={listScrollNode}
                />
              ))}
            </ul>
          </div>

          <div className="border-t border-sidebar-border my-3" />
        </div>

        {/* Bottom rail — Icons / Learn / Easings ------------------------
            Phase-25 UI fix: the rail used to be a `shrink-0` list and any
            future addition would overflow the viewport vertically. We
            now wrap it in a `flex-1 overflow-y-auto scrollbar-hide`
            container so new icons can be added indefinitely without
            breaking the sidebar footer. Visually identical when the
            icon count is short (nothing to scroll). */}
        <ul
          className={cn(
            "flex flex-col gap-0.5",
            "flex-1 overflow-y-auto scrollbar-hide",
            isCollapsed ? "mt-2" : "mt-0"
          )}
        >
          {railIds.map((id) => {
            const category = bottomCategoryMap.get(id)
            if (!category) return null
            const Icon =
              id === "library"
                ? Library
                : id === "whiteboard"
                  ? PencilRuler
                  : id === "focus"
                    ? Timer
                    : id === "clubs"
                      ? Users
                      : id === "insights"
                        ? Sparkles
                        : id === "planner"
                          ? CalendarDays
                          : Network /* Phase-25 — "conectin" */
            return (
              <li key={id}>
                <RailRow
                  collapsed={isCollapsed}
                  active={activeCategory === id}
                  disabled={category.locked}
                  onClick={() => !category.locked && onCategorySelect(id)}
                  tooltip={category.name}
                  icon={<Icon className="w-5 h-5 text-sidebar-muted" />}
                  label={
                    <>
                      <span className="text-sm flex-1 text-left">
                        {category.name}
                      </span>
                      {category.locked && (
                        <Lock className="w-3.5 h-3.5 text-sidebar-muted" />
                      )}
                    </>
                  }
                />
              </li>
            )
          })}
        </ul>
      </nav>

      {/* Footer --------------------------------------------------------- */}
      <footer
        className={cn(
          "shrink-0 flex flex-col gap-2",
          isCollapsed ? "px-0 pb-3 pt-4 items-center" : "px-3 pb-4 pt-4"
        )}
      >
        {/* Dark mode toggle ---------------------------------------------
            BUGFIX (phase 7): when collapsed we render only the icon node so
            the button's flex centre isn't offset by a zero-width label + gap.
            When expanded we render the full tri-layout (icon + label + switch).
        */}
        {isCollapsed ? (
          <IconTooltip label={isDarkMode ? "Light mode" : "Dark mode"} enabled>
            <button
              type="button"
              onClick={onToggleDarkMode}
              aria-label="Toggle dark mode"
              aria-pressed={isDarkMode}
              className={cn(
                "flex items-center justify-center",
                "w-10 h-10 rounded-full",
                "border border-sidebar-border text-sidebar-muted",
                "hover:bg-sidebar-hover hover:text-sidebar-foreground",
                "transition-colors"
              )}
            >
              {isDarkMode ? (
                <MoonIcon className="w-4 h-4" />
              ) : (
                <SunIcon className="w-4 h-4" />
              )}
            </button>
          </IconTooltip>
        ) : (
          <button
            type="button"
            onClick={onToggleDarkMode}
            aria-label="Toggle dark mode"
            aria-pressed={isDarkMode}
            className={cn(
              "flex items-center justify-between",
              "w-full px-4 py-3 rounded-full",
              "border border-sidebar-border text-sidebar-foreground",
              "hover:bg-sidebar-hover",
              "whitespace-nowrap overflow-hidden transition-colors"
            )}
          >
            <span className="flex items-center gap-3 min-w-0">
              <span className="flex items-center justify-center shrink-0 text-sidebar-muted">
                {isDarkMode ? (
                  <MoonIcon className="w-4 h-4" />
                ) : (
                  <SunIcon className="w-4 h-4" />
                )}
              </span>
              <span className="text-sm font-medium">
                {isDarkMode ? "Dark mode" : "Light mode"}
              </span>
            </span>

            {/* Phase-19 — toggle visual fix.
                Previously the knob travelled in the inverse direction of
                the `isDarkMode` state (ON → left edge). Re-aligned so
                ON → right edge (industry standard). Also swapped to a
                consistent `left-0.5` anchor + `translate-x-[18px]` on
                (track 36 − knob 16 − 2×inset 2 = 18) for pixel-perfect
                travel. */}
            <span
              className={cn(
                "relative h-5 w-9 rounded-full shrink-0 transition-colors",
                isDarkMode ? "bg-sidebar-active" : "bg-sidebar-border"
              )}
              aria-hidden="true"
            >
              <span
                className={cn(
                  "absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-sidebar-foreground",
                  "transition-transform duration-200 ease-out",
                  isDarkMode ? "translate-x-[18px]" : "translate-x-0"
                )}
              />
            </span>
          </button>
        )}

        {/* Buy me a coffee ----------------------------------------------
            Phase-11: the padlock that used to open the (mock) Vault has
            been replaced by a coffee cup that opens the BuyMeACoffeeModal.
            Same collapsed-vs-expanded split as the theme toggle so the
            icon stays dead-centre in both states.
        */}
        {isCollapsed ? (
          <IconTooltip label="Me pague um café" enabled>
            <button
              type="button"
              onClick={onOpenCoffee}
              aria-label="Me pague um café"
              className={cn(
                "flex items-center justify-center",
                "w-10 h-10 rounded-lg",
                "bg-black border border-sidebar-border hover:bg-black/80",
                "transition-colors"
              )}
            >
              <CoffeeIcon className="text-vault-green shrink-0 w-4 h-4" />
            </button>
          </IconTooltip>
        ) : (
          <button
            type="button"
            onClick={onOpenCoffee}
            className={cn(
              "flex items-center justify-center gap-2",
              "w-full px-4 py-3 rounded-xl",
              "bg-black border border-sidebar-border hover:bg-black/80",
              "text-white",
              "whitespace-nowrap overflow-hidden transition-colors"
            )}
            aria-label="Buy me a coffee"
          >
            <CoffeeIcon className="text-vault-green shrink-0 w-4 h-4" />
            <span className="text-sm font-medium">Buy me a coffee</span>
          </button>
        )}
      </footer>
    </aside>
  )
}

/**
 * RailRow — shared button layout for the five rail positions.
 *
 * When `collapsed` we render only the icon inside a `justify-center` button
 * AND wrap it in an IconTooltip for accessibility + UX parity with the
 * Osmo reference. The expanded layout is unchanged from phase 4.
 */
interface RailRowProps {
  icon: React.ReactNode
  label: React.ReactNode
  collapsed: boolean
  active: boolean
  disabled?: boolean
  onClick: () => void
  /** Tooltip text shown when `collapsed` is true. */
  tooltip: string
}

function RailRow({
  icon,
  label,
  collapsed,
  active,
  disabled,
  onClick,
  tooltip,
}: RailRowProps) {
  const button = (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "flex items-center rounded-lg transition-colors",
        // BUGFIX: the collapsed layout uses `justify-center` with NO gap and
        // NO expanded child. The label span stays mounted but gets clipped
        // to max-w-0 so GSAP's width animation looks silky — the key is that
        // `gap-0` guarantees the icon itself sits at the geometric centre.
        collapsed
          ? "w-10 h-10 justify-center mx-auto gap-0"
          : "w-full gap-3 px-3 py-2",
        active ? "bg-sidebar-active" : "hover:bg-sidebar-hover",
        disabled && "opacity-70 cursor-not-allowed hover:bg-transparent"
      )}
    >
      <span className="flex items-center justify-center shrink-0">{icon}</span>
      <span
        className={cn(
          "flex items-center gap-2 overflow-hidden whitespace-nowrap",
          "transition-all duration-200 ease-out",
          collapsed
            ? "max-w-0 opacity-0 pointer-events-none"
            : "flex-1 max-w-[220px] opacity-100 delay-150"
        )}
        aria-hidden={collapsed}
      >
        {label}
      </span>
    </button>
  )

  // Only mount the tooltip when collapsed to avoid the ARIA label flashing
  // on expanded rows (which already display the full text inline).
  return collapsed ? (
    <IconTooltip label={tooltip} enabled className="w-full">
      {button}
    </IconTooltip>
  ) : (
    button
  )
}
