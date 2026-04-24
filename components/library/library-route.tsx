"use client"

import { useEffect } from "react"
import type { LibraryView } from "@/types/pdf"
import { FreeBooksView } from "./free-books-view"
import { LibraryToggle, type LibraryHubTab } from "./library-toggle"
import { LikedBooksView } from "./liked-books-view"
import { PaidBooksView } from "./paid-books-view"
import { RecommendedBooksView } from "./recommended-books-view"
import { VirtualLibraryHub } from "./virtual-library-hub"

interface LibraryRouteProps {
  view: LibraryView
  onChangeView: (view: LibraryView) => void
  /* Phase-16 — Liked books wiring. Drilled from the store via MainContent. */
  likedIds: string[]
  onToggleLike: (id: string) => void
}

/**
 * LibraryRoute
 *
 * Thin coordinator that maps the `LibraryView` state owned by `useAppStore`
 * to one of the Library sub-screens. Keeping this switch here (rather than
 * in `main-content.tsx`) isolates the Library feature and keeps the main
 * SPA router ignorant of the sub-view enum.
 *
 * Phase-16 added the `"liked"` view plus the likes-related props that
 * flow down into the Recommendations and Liked screens.
 */
export function LibraryRoute({
  view,
  onChangeView,
  likedIds,
  onToggleLike,
}: LibraryRouteProps) {
  // Map LibraryView → hub tab for the top Biblioteca/Recomendações toggle.
  const hubTab: LibraryHubTab =
    view === "recommendations" || view === "liked"
      ? "recommendations"
      : "library"

  const handleTabChange = (tab: LibraryHubTab) => {
    onChangeView(tab === "recommendations" ? "recommendations" : "hub")
  }

  // Scroll to top on sub-view change so transitions feel like real page
  // changes rather than silent content swaps.
  useEffect(() => {
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" })
    }
  }, [view])

  if (view === "free") {
    return <FreeBooksView onBack={() => onChangeView("hub")} />
  }
  if (view === "paid") {
    return <PaidBooksView onBack={() => onChangeView("hub")} />
  }

  if (view === "recommendations" || view === "liked") {
    return (
      <>
        <div className="flex justify-center pt-8 px-8">
          {/* Top-level toggle — lets the user flip all the way back to the
              Biblioteca hub without diving through the sidebar. */}
          <LibraryToggle value={hubTab} onChange={handleTabChange} />
        </div>
        {view === "liked" ? (
          <LikedBooksView
            likedIds={likedIds}
            onToggleLike={onToggleLike}
            onChangeView={onChangeView}
          />
        ) : (
          <RecommendedBooksView
            likedIds={likedIds}
            onToggleLike={onToggleLike}
            onChangeView={onChangeView}
          />
        )}
      </>
    )
  }

  // Default: "hub"
  return (
    <VirtualLibraryHub
      tab={hubTab}
      onTabChange={handleTabChange}
      onSelectView={onChangeView}
    />
  )
}
