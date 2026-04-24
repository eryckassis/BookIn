"use client"

import {
  ArrowLeft,
  Bookmark,
  FileText,
  Lock,
  MoreHorizontal,
  Settings,
  Star,
} from "lucide-react"
import { ProfileBadge } from "./profile-badge"
import { TopBooksSection } from "./top-books-section"
import { PeopleSection } from "./people-section"
import { cn } from "@/lib/utils"
import type { PDFDocument, Person, UserProfile } from "@/types/pdf"

interface ProfileViewProps {
  profile: UserProfile
  totalPdfs: number
  favoritesCount: number
  onBack: () => void
  /** Top-4 books feeding the "Top Books this month" section. */
  topBooks: PDFDocument[]
  /** Followers shown as a horizontal row of circular avatars. */
  followers: Person[]
  /** People the current user follows, rendered identically to followers. */
  following: Person[]

  /* ------------------- Own-profile only (optional) --------------------- */
  /** Opens the edit-profile modal. Ignored when `isOwnProfile === false`. */
  onEdit?: () => void
  /** Opens the per-book edit modal from the top-books list. */
  onEditBook?: (doc: PDFDocument) => void
  /**
   * Phase-8: opens the per-person avatar modal. The list discriminator
   * tells the parent which store bucket to update.
   */
  onEditPersonAvatar?: (list: "followers" | "following", person: Person) => void

  /* ------------------- Public-profile only (Phase 10.1) ---------------- */
  /**
   * When false, the component renders the read-only variant used when the
   * current user is visiting another person's profile. Defaults to true so
   * existing call sites continue to work without changes.
   */
  isOwnProfile?: boolean
  /**
   * Follower count shown under the name. Used on BOTH variants now
   * (Phase-11): on the own profile it pulls from the reactive
   * `ownFollowerCount` store value; on a public profile it pulls from
   * the viewed user's record.
   */
  followerCount?: number
  /**
   * Following count shown alongside followers. Reactive on both variants
   * (own = derived from `mockUsers.filter(isFollowing).length`, public =
   * the viewed user's `followingCount`).
   */
  followingCount?: number
  /** Whether the visitor currently follows the public profile. */
  isFollowing?: boolean
  /** Toggle follow/unfollow for the public-profile owner. */
  onToggleFollow?: () => void
  /**
   * Solid hex color used as the banner gradient when the public profile
   * doesn't have its own banner image. Mirrors the Spotify reference.
   */
  coverColor?: string

  /* ------------------- Phase-18 — Private accounts --------------------- */
  /** Whether this profile is private. */
  isPrivate?: boolean
  /** Whether the current visitor has already sent a follow-request. */
  isRequested?: boolean
  /** Send (or cancel) a follow-request on a private profile. */
  onRequestFollow?: () => void
  /** Open the own-profile Settings page. Own-profile only. */
  onOpenSettings?: () => void
}

/**
 * ProfileView
 *
 * Unified component that renders both the visitor's own profile card and
 * the public (read-only) profile of another user. The `isOwnProfile` flag
 * — defaulted to true so existing callers keep their behaviour — swaps the
 * action area (Edit profile ↔ Follow/Unfollow + options menu), the header
 * copy, and toggles off every edit affordance (avatar camera overlays,
 * per-book edit row, Edit-profile button).
 *
 * Stacked zones:
 *   1. Cover banner — banner image (if any), else a solid `coverColor`,
 *      else the muted gradient fallback.
 *   2. Identity row — avatar + name + visitor stats (public) or muted
 *      subtitle (own). Primary action button (Edit / Follow) sits to the
 *      right with a secondary "…" options button on the public variant.
 *   3. Stats strip + info cards — own-profile only.
 *   4. Top Books this month (Spotify-inspired ranked list).
 *   5. Followers + Following horizontal avatar rails (read-only when
 *      viewing someone else; individually editable on the own profile).
 *
 * Every section below the hero uses IntersectionObserver lazy-reveal.
 */
export function ProfileView({
  profile,
  totalPdfs,
  favoritesCount,
  onBack,
  onEdit,
  topBooks,
  followers,
  following,
  onEditBook,
  onEditPersonAvatar,
  isOwnProfile = true,
  followerCount,
  followingCount,
  isFollowing = false,
  onToggleFollow,
  coverColor,
  isPrivate = false,
  isRequested = false,
  onRequestFollow,
  onOpenSettings,
}: ProfileViewProps) {
  /*
   * Phase-18 — private-profile gate.
   *
   * When viewing someone else's profile AND that account is private AND
   * the visitor is not already approved as a follower, we lock down
   * every rich section (Top Books / Followers / Following) and render a
   * big padlock card instead. The header (banner + avatar + name + the
   * Follow / Requested button) stays visible because that's the
   * canonical way to request access.
   */
  const isGated = !isOwnProfile && isPrivate && !isFollowing
  // Normalised header copy.
  //
  // Phase-11 — the own profile now also reads its follower/following
  // counts from the store. Whenever the caller passes either number we
  // build the "N Followers · M Following" subtitle; otherwise we fall
  // back to the neutral tagline so the header never looks empty if those
  // stats haven't been wired yet.
  const hasSocialStats =
    typeof followerCount === "number" || typeof followingCount === "number"
  const subtitle = hasSocialStats
    ? buildPublicSubtitle(followerCount, followingCount)
    : "Personal library member"

  return (
    <div className="px-4 md:px-8 pt-8 pb-16">
      {/* Top row: back button + page label */}
      <div className="flex items-center justify-between gap-4 mb-6">
        <button
          type="button"
          onClick={onBack}
          className={cn(
            "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full",
            "text-xs font-medium text-muted-foreground",
            "bg-muted hover:bg-sidebar-hover hover:text-foreground",
            "transition-colors"
          )}
          aria-label="Back to home"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          Back to library
        </button>

        <span className="text-xs font-medium tracking-wide uppercase text-muted-foreground">
          Profile
        </span>
      </div>

      {/* Business card container */}
      <article
        className={cn(
          "relative w-full rounded-2xl overflow-hidden",
          "border border-border/60 bg-card"
        )}
      >
        {/* Banner / Cover */}
        <div
          className={cn(
            "relative w-full h-48 md:h-64",
            "bg-gradient-to-br from-muted via-card to-muted"
          )}
          style={
            !profile.bannerUrl && coverColor
              ? {
                  backgroundImage: `linear-gradient(135deg, ${coverColor} 0%, ${coverColor}99 55%, transparent 140%)`,
                }
              : undefined
          }
        >
          {profile.bannerUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={profile.bannerUrl || "/placeholder.svg"}
              alt=""
              className="absolute inset-0 w-full h-full object-cover"
              draggable={false}
            />
          )}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-card to-transparent"
          />
        </div>

        {/* Identity row */}
        <div className="relative px-6 md:px-8 pb-8">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 md:gap-6">
            <div className="flex items-end gap-4 -mt-16 md:-mt-20">
              <ProfileBadge
                profile={profile}
                size="lg"
                asDisplay
                className="ring-4 ring-card shadow-lg"
              />
              <div className="pb-1 min-w-0">
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Profile
                </p>
                <h1 className="text-2xl md:text-4xl font-light tracking-tight text-foreground truncate">
                  {profile.name}
                </h1>
                <p className="text-sm text-muted-foreground mt-0.5">
                  {subtitle}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 md:mb-1">
              {isOwnProfile ? (
                <>
                  <button
                    type="button"
                    onClick={onEdit}
                    className={cn(
                      "inline-flex items-center gap-2 px-4 py-2 rounded-full",
                      "bg-foreground text-background text-sm font-medium",
                      "hover:opacity-90 transition-opacity"
                    )}
                  >
                    Edit profile
                  </button>
                  {onOpenSettings && (
                    <button
                      type="button"
                      onClick={onOpenSettings}
                      aria-label="Open settings"
                      className={cn(
                        "flex items-center justify-center w-9 h-9 rounded-full",
                        "border border-border text-muted-foreground",
                        "hover:text-foreground hover:border-foreground/60 transition-colors"
                      )}
                    >
                      <Settings className="w-4 h-4" aria-hidden="true" />
                    </button>
                  )}
                </>
              ) : (
                <>
                  {/*
                   * Phase-18 — private profiles use a three-state button:
                   *   - Follow    (public or already public→approved)
                   *   - Requested (private + request pending)
                   *   - Following (already approved follower)
                   */}
                  {(() => {
                    if (isFollowing) {
                      return (
                        <button
                          type="button"
                          onClick={onToggleFollow}
                          aria-pressed
                          className={cn(
                            "inline-flex items-center justify-center px-5 py-2 rounded-full",
                            "text-sm font-semibold transition-colors border",
                            "border-border text-foreground hover:border-foreground/60"
                          )}
                        >
                          Following
                        </button>
                      )
                    }
                    if (isPrivate) {
                      return (
                        <button
                          type="button"
                          onClick={onRequestFollow}
                          aria-pressed={isRequested}
                          className={cn(
                            "inline-flex items-center justify-center px-5 py-2 rounded-full",
                            "text-sm font-semibold transition-colors border",
                            isRequested
                              ? "border-border text-muted-foreground hover:text-foreground"
                              : "border-foreground bg-foreground text-background hover:opacity-90"
                          )}
                        >
                          {isRequested ? "Requested" : "Follow"}
                        </button>
                      )
                    }
                    return (
                      <button
                        type="button"
                        onClick={onToggleFollow}
                        aria-pressed={false}
                        className={cn(
                          "inline-flex items-center justify-center px-5 py-2 rounded-full",
                          "text-sm font-semibold transition-colors border",
                          "border-foreground bg-foreground text-background hover:opacity-90"
                        )}
                      >
                        Follow
                      </button>
                    )
                  })()}
                  <button
                    type="button"
                    aria-label="More options"
                    className={cn(
                      "flex items-center justify-center w-9 h-9 rounded-full",
                      "border border-border text-muted-foreground",
                      "hover:text-foreground hover:border-foreground/60 transition-colors"
                    )}
                  >
                    <MoreHorizontal className="w-4 h-4" aria-hidden="true" />
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Stats strip — own-profile only. The public variant communicates
              stats inline via the subtitle ("X Followers · Y Following"). */}
          {isOwnProfile && (
            <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 max-w-md">
              <StatTile
                icon={<FileText className="w-4 h-4" />}
                label="Resources"
                value={totalPdfs}
              />
              <StatTile
                icon={<Bookmark className="w-4 h-4" />}
                label="Favorites"
                value={favoritesCount}
              />
            </div>
          )}
        </div>
      </article>

      {/* Secondary info block — own-profile only. */}
      {isOwnProfile && (
        <section className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-4 max-w-3xl">
          <InfoCard
            title="Membership"
            body="You're on the Free plan. Upgrade anytime to unlock premium categories and locked resources."
            icon={<Star className="w-4 h-4" />}
          />
          <InfoCard
            title="Getting started"
            body="Upload your own PDFs on the home page, tap the bookmark to favorite, and use the pencil icon to rename or recrop a cover."
            icon={<FileText className="w-4 h-4" />}
          />
        </section>
      )}

      {/*
       * Phase-18 — private profile lock screen.
       *
       * Replaces Top Books / Followers / Following with a large padlock
       * card when the visitor isn't approved. The hero above is still
       * fully visible so the user can request access / see the bio.
       */}
      {isGated ? (
        <PrivateLockCard
          name={profile.name}
          isRequested={isRequested}
          onRequestFollow={onRequestFollow}
        />
      ) : (
        <>
          {/* Top Books this month — Spotify-inspired list, lazy reveal.
              The per-row edit handler is only wired for the own profile so
              visitors can't rename someone else's library. */}
          <TopBooksSection
            books={topBooks}
            onEdit={isOwnProfile ? onEditBook : undefined}
          />

          {/* Followers — only shows "Show all" when >= 10 items.
              Avatar-edit overlays are suppressed in read-only mode. */}
          <PeopleSection
            title="Followers"
            people={followers}
            onEditAvatar={
              isOwnProfile && onEditPersonAvatar
                ? (person) => onEditPersonAvatar("followers", person)
                : undefined
            }
          />

          {/* Following — same component, separate list. */}
          <PeopleSection
            title="Following"
            people={following}
            onEditAvatar={
              isOwnProfile && onEditPersonAvatar
                ? (person) => onEditPersonAvatar("following", person)
                : undefined
            }
          />
        </>
      )}
    </div>
  )
}

/**
 * PrivateLockCard — Phase-18.
 *
 * Simple, centred placeholder explaining why the profile is locked +
 * a CTA that mirrors the header's Follow / Requested button so users
 * who scroll past the hero still have access to the same action.
 */
function PrivateLockCard({
  name,
  isRequested,
  onRequestFollow,
}: {
  name: string
  isRequested: boolean
  onRequestFollow?: () => void
}) {
  return (
    <section
      aria-label="Conta privada"
      className="mt-12 rounded-2xl border border-border bg-card px-6 py-14 text-center max-w-xl mx-auto"
    >
      <div
        aria-hidden="true"
        className={cn(
          "mx-auto mb-5 flex items-center justify-center",
          "w-14 h-14 rounded-full bg-muted text-foreground"
        )}
      >
        <Lock className="w-6 h-6" />
      </div>
      <h2 className="text-xl font-semibold tracking-tight text-foreground">
        Esta conta é privada
      </h2>
      <p className="text-sm text-muted-foreground mt-2 max-w-sm mx-auto leading-relaxed">
        Siga {name} para ver seus livros favoritos, clubes e insights
        destacados.
      </p>
      {onRequestFollow && (
        <button
          type="button"
          onClick={onRequestFollow}
          className={cn(
            "mt-6 inline-flex items-center justify-center px-6 h-10 rounded-full",
            "text-sm font-semibold transition-colors",
            isRequested
              ? "border border-border text-muted-foreground hover:text-foreground"
              : "bg-[color:var(--sidebar-brand)] text-white hover:opacity-90"
          )}
        >
          {isRequested ? "Pedido enviado" : "Pedir para seguir"}
        </button>
      )}
    </section>
  )
}

/* -------------------------------------------------------------------------- */
/*                              Internal helpers                              */
/* -------------------------------------------------------------------------- */

/**
 * Builds the "N Followers · M Following" subtitle, gracefully skipping any
 * field the caller didn't supply so the line never looks malformed.
 */
function buildPublicSubtitle(
  followerCount: number | undefined,
  followingCount: number | undefined
): string {
  const parts: string[] = []
  if (typeof followerCount === "number") {
    parts.push(`${followerCount} ${followerCount === 1 ? "Follower" : "Followers"}`)
  }
  if (typeof followingCount === "number") {
    parts.push(`${followingCount} Following`)
  }
  return parts.join(" \u00b7 ")
}

function StatTile({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode
  label: string
  value: number
}) {
  return (
    <div
      className={cn(
        "flex items-center gap-3 px-4 py-3 rounded-xl",
        "bg-muted/60 border border-border/50"
      )}
    >
      <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-background text-muted-foreground">
        {icon}
      </span>
      <div className="flex flex-col leading-tight">
        <span className="text-xs text-muted-foreground">{label}</span>
        <span className="text-lg font-semibold text-foreground tabular-nums">
          {value}
        </span>
      </div>
    </div>
  )
}

function InfoCard({
  icon,
  title,
  body,
}: {
  icon: React.ReactNode
  title: string
  body: string
}) {
  return (
    <div
      className={cn(
        "p-5 rounded-2xl",
        "bg-card border border-border/60"
      )}
    >
      <div className="flex items-center gap-2 mb-2 text-muted-foreground">
        <span className="flex items-center justify-center w-7 h-7 rounded-md bg-muted text-foreground">
          {icon}
        </span>
        <h3 className="text-sm font-medium text-foreground">{title}</h3>
      </div>
      <p className="text-sm text-muted-foreground leading-relaxed">{body}</p>
    </div>
  )
}
