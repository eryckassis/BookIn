"use client"

import { Bookmark, ChevronRight } from "lucide-react"
import { ProfileBadge } from "@/components/profile/profile-badge"
import { NotificationBell, UserSearch } from "@/components/social"
import { cn } from "@/lib/utils"
import type {
  AppPage,
  MockUser,
  Notification,
  UserProfile,
} from "@/types/pdf"

interface MainHeaderProps {
  page: AppPage
  searchTerm: string
  onSearchChange: (value: string) => void
  onToggleFavorites: () => void
  favoritesCount: number
  profile: UserProfile
  onOpenProfile: () => void
  // Phase-10.1: social wiring.
  filterUsers: (term: string) => MockUser[]
  onToggleFollow: (id: string) => void
  onSelectUser: (id: string) => void
  notifications: Notification[]
  unreadNotificationCount: number
  onNotificationsOpen: () => void
  onAcceptFollowRequest: (id: string) => void
  onDeclineFollowRequest: (id: string) => void
}

/**
 * Sticky header that lives inside the scrollable main area.
 *
 * Phase-10.1: the plain search `<input>` was replaced by `<UserSearch>` so
 * the same pill also exposes a dropdown of matching users, and a
 * `<NotificationBell>` was dropped in between Favorites and the profile
 * badge. Cmd/Ctrl + K focus + Escape-to-clear now live inside `UserSearch`.
 */
export function MainHeader({
  page,
  searchTerm,
  onSearchChange,
  onToggleFavorites,
  favoritesCount,
  profile,
  onOpenProfile,
  filterUsers,
  onToggleFollow,
  onSelectUser,
  notifications,
  unreadNotificationCount,
  onNotificationsOpen,
  onAcceptFollowRequest,
  onDeclineFollowRequest,
}: MainHeaderProps) {
  const isFavorites = page === "favorites"
  const isProfile = page === "profile"
  const isUserProfile = page === "user-profile"
  const breadcrumbLabel = isUserProfile
    ? "User"
    : isProfile
      ? "Profile"
      : isFavorites
        ? "Favorites"
        : "Free"

  return (
    <header
      className={cn(
        "sticky top-0 z-30 flex items-center justify-between gap-4",
        "px-8 py-4 bg-background/80 backdrop-blur-md",
        "border-b border-border/40"
      )}
    >
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="flex items-center gap-2 text-sm text-muted-foreground"
      >
        <span className="font-medium">Demo Vault</span>
        <ChevronRight className="w-3.5 h-3.5 opacity-60" aria-hidden="true" />
        <span
          className={cn(
            "px-2.5 py-1 rounded-md text-xs font-medium",
            "bg-muted text-foreground"
          )}
        >
          {breadcrumbLabel}
        </span>
      </nav>

      {/* Right controls */}
      <div className="flex items-center gap-2">
        {/* Search — now carries the user-lookup dropdown. */}
        <UserSearch
          searchTerm={searchTerm}
          onSearchChange={onSearchChange}
          filterUsers={filterUsers}
          onToggleFollow={onToggleFollow}
          onSelectUser={onSelectUser}
        />

        {/* Favorites toggle */}
        <button
          type="button"
          onClick={onToggleFavorites}
          aria-pressed={isFavorites}
          aria-label={
            isFavorites ? "Back to all resources" : "View favorites"
          }
          className={cn(
            "relative p-2.5 rounded-full transition-colors",
            "border border-transparent",
            isFavorites
              ? "bg-accent/15 text-accent border-accent/40"
              : "bg-muted/60 hover:bg-muted text-foreground"
          )}
        >
          <Bookmark
            className={cn("w-4 h-4", isFavorites && "fill-current")}
            aria-hidden="true"
          />
          {favoritesCount > 0 && !isFavorites && (
            <span
              className={cn(
                "absolute -top-1 -right-1 min-w-[1.1rem] h-[1.1rem]",
                "flex items-center justify-center px-1 rounded-full",
                "bg-accent text-accent-foreground",
                "text-[10px] font-semibold leading-none"
              )}
              aria-hidden="true"
            >
              {favoritesCount}
            </span>
          )}
        </button>

        {/* Notification bell */}
        <NotificationBell
          notifications={notifications}
          unreadCount={unreadNotificationCount}
          onOpen={onNotificationsOpen}
          onAccept={onAcceptFollowRequest}
          onDecline={onDeclineFollowRequest}
        />

        {/* Profile badge — SPA route trigger for the own-profile view. */}
        <ProfileBadge
          profile={profile}
          onClick={onOpenProfile}
          isActive={isProfile}
          size="sm"
          className="ml-1"
        />
      </div>
    </header>
  )
}
