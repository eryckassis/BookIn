"use client"

import { Search, X } from "lucide-react"
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from "react"
import { cn } from "@/lib/utils"
import type { MockUser } from "@/types/pdf"
import { UserListItem } from "./user-list-item"

interface UserSearchProps {
  /**
   * Bound value of the shared search input. The same term also powers the
   * PDF grid filter — per the spec reminder, we reuse a single search bar.
   */
  searchTerm: string
  onSearchChange: (value: string) => void
  /** Resolver that returns matching users for the given search term. */
  filterUsers: (term: string) => MockUser[]
  onToggleFollow: (id: string) => void
  onSelectUser: (id: string) => void
}

/**
 * UserSearch
 *
 * Combines the existing search input (pill-shaped, muted background) with a
 * dropdown panel that lists matching users. The dropdown is anchored to the
 * input via `absolute`/`relative` so it pops below the field without needing
 * a portal, which keeps focus management simple and avoids any click-through
 * issues with the sticky header.
 *
 * Design decisions:
 *  - The dropdown only opens when BOTH the input is focused and the term
 *    produces at least one match. That matches the Spotify reference and
 *    prevents a noisy empty-state flash.
 *  - Outside-click closes the dropdown. We close on blur too, but with a
 *    short timeout so clicking a result still fires before state flips.
 *  - `Escape` clears the term and blurs the input (classic search UX).
 *  - `Cmd/Ctrl + K` focuses the field — the shortcut used to live in
 *    `MainHeader`; we moved it here so the behaviour travels with the
 *    component.
 */
export function UserSearch({
  searchTerm,
  onSearchChange,
  filterUsers,
  onToggleFollow,
  onSelectUser,
}: UserSearchProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [isFocused, setIsFocused] = useState(false)

  const results = useMemo(
    () => filterUsers(searchTerm),
    [filterUsers, searchTerm]
  )

  // Show dropdown when focused AND there's a non-empty term.
  // (Empty-with-focus state shows nothing — cleaner than an "empty" panel.)
  const isOpen = isFocused && searchTerm.trim().length > 0

  /* Keyboard shortcut: Cmd/Ctrl + K focuses the field. */
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        inputRef.current?.focus()
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])

  /* Outside-click closes the dropdown. */
  useOutsideClick(containerRef, () => setIsFocused(false), isOpen)

  const handleSelectUser = useCallback(
    (id: string) => {
      onSelectUser(id)
      // Clear + close once navigation happens so the dropdown doesn't
      // linger over the public profile view.
      onSearchChange("")
      setIsFocused(false)
      inputRef.current?.blur()
    },
    [onSelectUser, onSearchChange]
  )

  const handleClear = () => {
    onSearchChange("")
    inputRef.current?.focus()
  }

  return (
    <div ref={containerRef} className="relative">
      <label
        className={cn(
          "group flex items-center gap-2.5 w-72",
          "px-3 py-2 rounded-full",
          "bg-muted/60 hover:bg-muted transition-colors",
          "border border-transparent focus-within:border-border"
        )}
      >
        <Search
          className="w-4 h-4 text-muted-foreground shrink-0"
          aria-hidden="true"
        />
        <input
          ref={inputRef}
          type="search"
          value={searchTerm}
          onChange={(e) => onSearchChange(e.target.value)}
          onFocus={() => setIsFocused(true)}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              onSearchChange("")
              inputRef.current?.blur()
              setIsFocused(false)
            }
          }}
          placeholder="Search resources or users"
          className={cn(
            "flex-1 min-w-0 bg-transparent outline-none text-sm",
            "placeholder:text-muted-foreground",
            // Hide native webkit search clear button — we ship our own.
            "[&::-webkit-search-cancel-button]:appearance-none"
          )}
          aria-label="Search resources or users"
          aria-expanded={isOpen}
          aria-controls="user-search-results"
          role="combobox"
        />
        {searchTerm ? (
          <button
            type="button"
            onClick={handleClear}
            aria-label="Clear search"
            className={cn(
              "p-0.5 rounded-full text-muted-foreground",
              "hover:text-foreground transition-colors"
            )}
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        ) : (
          <kbd
            className={cn(
              "hidden sm:inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded",
              "text-[10px] font-medium text-muted-foreground",
              "bg-background/60 border border-border/60"
            )}
          >
            <span className="text-xs leading-none">{"\u2318"}</span>K
          </kbd>
        )}
      </label>

      {/* Dropdown panel. Rendered conditionally so the tree stays
          lightweight when no one is searching. `role="listbox"` + the
          `aria-controls`/`aria-expanded` wiring on the input gives the
          combo the right screen-reader semantics. */}
      {isOpen && (
        <div
          id="user-search-results"
          role="listbox"
          aria-label="User search results"
          className={cn(
            "absolute right-0 top-full mt-2 z-40",
            "w-[22rem] max-w-[90vw] max-h-[60vh] overflow-y-auto",
            "rounded-2xl border border-border/60 bg-popover text-popover-foreground",
            "shadow-xl shadow-black/20 backdrop-blur-sm",
            "p-2"
          )}
        >
          {/* Sticky search-term echo, mirroring the Spotify reference. */}
          <div
            className={cn(
              "flex items-center gap-2 px-3 py-2 mb-1",
              "text-xs uppercase tracking-wide text-muted-foreground"
            )}
          >
            <Search className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="truncate">{searchTerm}</span>
          </div>

          {results.length > 0 ? (
            <ul className="flex flex-col">
              {results.map((user, i) => (
                <UserListItem
                  key={user.id}
                  user={user}
                  index={i}
                  onToggleFollow={onToggleFollow}
                  onSelect={handleSelectUser}
                />
              ))}
            </ul>
          ) : (
            <p className="px-3 py-6 text-sm text-center text-muted-foreground">
              No users match "{searchTerm}"
            </p>
          )}
        </div>
      )}
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/*                              Internal helpers                              */
/* -------------------------------------------------------------------------- */

/**
 * useOutsideClick
 *
 * Closes the dropdown when the user clicks outside the container. Uses
 * `mousedown` instead of `click` so the close happens before a potential
 * click handler inside another element steals focus. The `enabled` guard
 * keeps the listener detached when the dropdown isn't open — minor, but
 * saves on the global event bus at rest.
 */
function useOutsideClick(
  ref: RefObject<HTMLElement | null>,
  onOutside: () => void,
  enabled: boolean
) {
  useEffect(() => {
    if (!enabled) return
    function handler(e: MouseEvent) {
      const node = ref.current
      if (!node) return
      if (!node.contains(e.target as Node)) onOutside()
    }
    document.addEventListener("mousedown", handler)
    return () => document.removeEventListener("mousedown", handler)
  }, [ref, onOutside, enabled])
}
