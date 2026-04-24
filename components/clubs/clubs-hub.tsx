"use client"

/**
 * ClubsHub
 *
 * Phase-15 — the Book Clubs landing screen. Lists every club the user
 * has access to (seed + user-created) as visual cards and exposes a
 * prominent "Start a club" CTA.
 *
 * Keeps the data side trivial: renders whatever BookClubs the store
 * hands it. Card clicks bubble to `onOpenClub(id)` so routing stays
 * owned by the app shell.
 */

import { ArrowLeft, BookOpen, Plus, Users } from "lucide-react"
import { cn } from "@/lib/utils"
import type { BookClub } from "@/types/pdf"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"

interface ClubsHubProps {
  clubs: BookClub[]
  onOpenClub: (id: string) => void
  onCreateClub: () => void
  onBack: () => void
}

export function ClubsHub({
  clubs,
  onOpenClub,
  onCreateClub,
  onBack,
}: ClubsHubProps) {
  return (
    <div className="px-8 pt-8 pb-20">
      <div className="flex items-start justify-between gap-4 mb-10">
        <div className="flex items-baseline gap-3">
          <button
            type="button"
            onClick={onBack}
            className={cn(
              "mr-1 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full",
              "text-xs font-medium text-muted-foreground",
              "bg-muted hover:bg-sidebar-hover hover:text-foreground",
              "transition-colors"
            )}
            aria-label="Back to home"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            Back
          </button>
          <h1 className="text-4xl md:text-5xl font-light tracking-tight text-foreground text-balance">
            Book Clubs
          </h1>
          <sup className="text-base text-muted-foreground">{clubs.length}</sup>
        </div>
        <button
          type="button"
          onClick={onCreateClub}
          className={cn(
            "inline-flex items-center gap-2 px-4 py-2.5 rounded-full",
            "bg-foreground text-background text-sm font-medium",
            "hover:opacity-90 transition-opacity"
          )}
        >
          <Plus className="w-4 h-4" />
          Start a club
        </button>
      </div>

      {clubs.length === 0 ? (
        <EmptyState onCreateClub={onCreateClub} />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {clubs.map((club) => (
            <ClubCard
              key={club.id}
              club={club}
              onOpen={() => onOpenClub(club.id)}
            />
          ))}
        </div>
      )}
    </div>
  )
}

function ClubCard({
  club,
  onOpen,
}: {
  club: BookClub
  onOpen: () => void
}) {
  const visibleMembers = club.members.slice(0, 5)
  const remaining = club.members.length - visibleMembers.length

  return (
    <button
      type="button"
      onClick={onOpen}
      className={cn(
        "group relative text-left rounded-2xl overflow-hidden",
        "bg-card border border-border",
        "hover:border-foreground/30 hover:-translate-y-0.5",
        "transition-all shadow-sm"
      )}
    >
      {/* Cover */}
      <div
        className="h-32 relative"
        style={
          club.coverUrl
            ? {
                backgroundImage: `url(${club.coverUrl})`,
                backgroundSize: "cover",
                backgroundPosition: "center",
              }
            : { background: club.coverColor ?? "#6840ff" }
        }
      >
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
        <div className="absolute top-3 left-3 flex items-center gap-1 text-[10px] uppercase tracking-[0.14em] text-white/85 bg-black/30 backdrop-blur px-2 py-1 rounded-full">
          <Users className="w-3 h-3" />
          {club.members.length} members
        </div>
      </div>

      {/* Body */}
      <div className="p-5 space-y-3">
        <div>
          <h3 className="text-lg font-medium text-foreground text-balance">
            {club.name}
          </h3>
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground mt-1 truncate">
            <BookOpen className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Reading: {club.bookTitle}</span>
          </p>
        </div>

        {/* Member avatars */}
        <div className="flex items-center -space-x-2">
          {visibleMembers.map((m) => (
            <Avatar
              key={m.id}
              className="w-7 h-7 border-2 border-card"
            >
              <AvatarImage src={m.avatarUrl} alt={m.name} />
              <AvatarFallback className="text-[10px] bg-muted">
                {m.name.slice(0, 2).toUpperCase()}
              </AvatarFallback>
            </Avatar>
          ))}
          {remaining > 0 && (
            <span className="inline-flex items-center justify-center w-7 h-7 rounded-full border-2 border-card bg-muted text-[10px] text-muted-foreground font-medium">
              +{remaining}
            </span>
          )}
        </div>
      </div>
    </button>
  )
}

function EmptyState({ onCreateClub }: { onCreateClub: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <span className="flex items-center justify-center w-14 h-14 rounded-full bg-muted mb-5">
        <Users className="w-6 h-6 text-muted-foreground" />
      </span>
      <p className="text-lg font-medium text-foreground mb-1">
        No clubs yet
      </p>
      <p className="text-sm text-muted-foreground mb-5 max-w-sm">
        Create a virtual room around a book you love and invite friends to
        read along with you.
      </p>
      <button
        type="button"
        onClick={onCreateClub}
        className={cn(
          "inline-flex items-center gap-2 px-4 py-2 rounded-full",
          "bg-foreground text-background text-sm font-medium",
          "hover:opacity-90 transition-opacity"
        )}
      >
        <Plus className="w-4 h-4" />
        Start your first club
      </button>
    </div>
  )
}
