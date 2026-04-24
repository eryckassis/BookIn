"use client"

import { Bell, Check, UserRound, X } from "lucide-react"
import { useMemo } from "react"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { cn } from "@/lib/utils"
import type { Notification } from "@/types/pdf"

interface NotificationBellProps {
  notifications: Notification[]
  unreadCount: number
  onOpen: () => void
  onAccept: (id: string) => void
  onDecline: (id: string) => void
}

/**
 * NotificationBell
 *
 * Icon + red-dot badge lives in the header; clicking opens a Popover that
 * lists the most recent notifications. Each follow-request row surfaces
 * Accept / Decline controls inline — matching the spec mock of "User 2
 * quer seguir você" with two primary actions.
 *
 * Design notes:
 *  - Uses the shared Radix `Popover` so positioning/collision handling is
 *    battle-tested across viewports.
 *  - We flip ALL notifications to `read` the instant the popover opens so
 *    the badge clears immediately (UX parity with Spotify/Instagram).
 *  - Accepted/Declined rows stay mounted but fade their actions out and
 *    tag the status — this gives the user visible feedback without making
 *    rows disappear mid-interaction.
 */
export function NotificationBell({
  notifications,
  unreadCount,
  onOpen,
  onAccept,
  onDecline,
}: NotificationBellProps) {
  /* Sort newest-first so the latest activity is always at the top of the
     popover without asking the store to keep the list sorted. */
  const ordered = useMemo(
    () =>
      [...notifications].sort(
        (a, b) => b.createdAt.getTime() - a.createdAt.getTime()
      ),
    [notifications]
  )

  return (
    <Popover
      onOpenChange={(open) => {
        if (open) onOpen()
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={
            unreadCount > 0
              ? `${unreadCount} unread notifications`
              : "Notifications"
          }
          className={cn(
            "relative p-2.5 rounded-full transition-colors",
            "border border-transparent",
            "bg-muted/60 hover:bg-muted text-foreground"
          )}
        >
          <Bell className="w-4 h-4" aria-hidden="true" />
          {unreadCount > 0 && (
            <span
              className={cn(
                "absolute -top-1 -right-1 min-w-[1.1rem] h-[1.1rem]",
                "flex items-center justify-center px-1 rounded-full",
                "bg-red-500 text-white",
                "text-[10px] font-semibold leading-none",
                "ring-2 ring-background"
              )}
              aria-hidden="true"
            >
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </button>
      </PopoverTrigger>

      <PopoverContent
        align="end"
        sideOffset={8}
        className={cn(
          "w-[22rem] max-w-[90vw] p-0 overflow-hidden",
          "rounded-2xl border-border/60"
        )}
      >
        <header className="flex items-center justify-between px-4 py-3 border-b border-border/60">
          <h3 className="text-sm font-semibold text-foreground">
            Notifications
          </h3>
          {unreadCount > 0 && (
            <span className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
              {unreadCount} new
            </span>
          )}
        </header>

        {ordered.length === 0 ? (
          <p className="px-4 py-10 text-sm text-center text-muted-foreground">
            You're all caught up.
          </p>
        ) : (
          <ul className="flex flex-col max-h-[60vh] overflow-y-auto">
            {ordered.map((notification) => (
              <NotificationRow
                key={notification.id}
                notification={notification}
                onAccept={onAccept}
                onDecline={onDecline}
              />
            ))}
          </ul>
        )}
      </PopoverContent>
    </Popover>
  )
}

/* -------------------------------------------------------------------------- */
/*                              Internal helpers                              */
/* -------------------------------------------------------------------------- */

interface NotificationRowProps {
  notification: Notification
  onAccept: (id: string) => void
  onDecline: (id: string) => void
}

function NotificationRow({
  notification,
  onAccept,
  onDecline,
}: NotificationRowProps) {
  const isPending = notification.status === "pending"
  const isFollowRequest = notification.type === "follow-request"

  const message = useMemo(() => {
    if (notification.message) return notification.message
    if (isFollowRequest) return `wants to follow you`
    if (notification.type === "new-follower") return `started following you`
    return ""
  }, [notification, isFollowRequest])

  return (
    <li
      className={cn(
        "flex items-start gap-3 px-4 py-3",
        "border-b border-border/40 last:border-b-0",
        !notification.read && "bg-muted/30"
      )}
    >
      {/* Avatar */}
      <span
        className={cn(
          "shrink-0 w-9 h-9 rounded-full overflow-hidden",
          "bg-muted flex items-center justify-center border border-border/40"
        )}
      >
        {notification.userAvatar ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={notification.userAvatar || "/placeholder.svg"}
            alt=""
            loading="lazy"
            className="w-full h-full object-cover"
            draggable={false}
          />
        ) : (
          <UserRound
            className="w-4 h-4 text-muted-foreground/70"
            aria-hidden="true"
          />
        )}
      </span>

      {/* Copy + actions */}
      <div className="flex-1 min-w-0">
        <p className="text-sm text-foreground leading-snug">
          <span className="font-semibold">{notification.userName}</span>{" "}
          <span className="text-muted-foreground">{message}</span>
        </p>
        <p className="text-[11px] text-muted-foreground mt-0.5">
          {formatRelativeTime(notification.createdAt)}
        </p>

        {isFollowRequest && isPending && (
          <div className="flex items-center gap-2 mt-2">
            <button
              type="button"
              onClick={() => onAccept(notification.id)}
              className={cn(
                "inline-flex items-center gap-1 px-3 py-1 rounded-full",
                "bg-foreground text-background text-xs font-semibold",
                "hover:opacity-90 transition-opacity"
              )}
            >
              <Check className="w-3 h-3" aria-hidden="true" />
              Accept
            </button>
            <button
              type="button"
              onClick={() => onDecline(notification.id)}
              className={cn(
                "inline-flex items-center gap-1 px-3 py-1 rounded-full",
                "border border-border text-foreground text-xs font-semibold",
                "hover:border-foreground/60 transition-colors"
              )}
            >
              <X className="w-3 h-3" aria-hidden="true" />
              Decline
            </button>
          </div>
        )}

        {isFollowRequest && !isPending && (
          <p className="mt-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            {notification.status === "accepted" ? "Accepted" : "Declined"}
          </p>
        )}
      </div>
    </li>
  )
}

/**
 * formatRelativeTime
 *
 * Compact relative formatter ("2m", "3h", "5d"). Intentionally simple —
 * avoids pulling in a full i18n lib for what amounts to a handful of
 * notification timestamps.
 */
function formatRelativeTime(date: Date): string {
  const now = Date.now()
  const diff = Math.max(0, now - date.getTime())
  const minutes = Math.floor(diff / 60_000)
  if (minutes < 1) return "just now"
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days}d ago`
  const weeks = Math.floor(days / 7)
  return `${weeks}w ago`
}
