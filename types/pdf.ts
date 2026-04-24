export interface PDFDocument {
  id: string
  name: string
  thumbnail?: string
  /** Author of the book / PDF. Optional so existing records stay valid. */
  author?: string
  /**
   * Literary genre id. Matches one of the GENRE_DEFINITIONS ids below so
   * the sidebar counts can be computed with O(n) pass over the list.
   */
  genre?: GenreId
  file: File | null
  url: string
  createdAt: Date
  /**
   * Phase-18 — cumulative reading time in **milliseconds** aggregated
   * across every session. Used by the "Top Books this month" selector
   * on the profile to auto-rank the list by "most time read". Optional
   * so existing records (and newly-uploaded ones) stay valid with 0.
   */
  readingTimeMs?: number
}

export interface Category {
  id: string
  name: string
  count: number
  locked: boolean
}

export type AppPage =
  | "home"
  | "favorites"
  | "profile"
  | "user-profile"
  /** Phase-14 — Virtual Library hub and its sub-views. */
  | "library"
  /** Phase-14 — Study Whiteboard (Excalidraw canvas). */
  | "whiteboard"
  /** Phase-15 — Focus Mode dashboard (habits, streak, reading pace). */
  | "focus"
  /** Phase-15 — Book Clubs hub (grid of joinable clubs). */
  | "clubs"
  /** Phase-15 — Single club "Virtual Room" (header, progress, feed). */
  | "club-room"
  /** Phase-18 — Cofre de Insights (spaced-repetition flashcards). */
  | "insights"
  /** Phase-18 — Account Settings (email / password / privacy toggle). */
  | "settings"
  /** Phase-22 — Productivity Suite: Smart Calendar + Routine Tracker. */
  | "planner"
  /** Phase-25 — ConectIn: Obsidian-style PKM with markdown + knowledge graph. */
  | "conectin"

/**
 * Phase-14 — Virtual Library sub-views.
 *
 *  - "hub"             The landing screen with the two big category cards.
 *  - "free"            Grid of free book repositories (Gutenberg, etc).
 *  - "paid"            Grid of official bookstores (Amazon, Kobo, etc).
 *  - "recommendations" Personalised mock recommendations by genre.
 *  - "liked"           Phase-16 — books the user has explicitly "liked".
 */
export type LibraryView = "hub" | "free" | "paid" | "recommendations" | "liked"

/**
 * Phase-16 — Recommendation book shape shared across RecommendedBooksView
 * and LikedBooksView. Kept in the global types so the recommendation
 * engine (and the Liked view) can consume the same identity + genre.
 */
export interface RecommendationBook {
  id: string
  title: string
  author: string
  cover: string
  genre: string
  tagline: string
  /** Optional synopsis shown on the PixelTransition reverse side. */
  synopsis?: string
}

/**
 * UserProfile
 *
 * Minimal user profile shape held in the SPA store.
 * Both avatarUrl and bannerUrl are plain strings (data URLs or object URLs)
 * so the profile view can render any image type uniformly — including
 * animated GIFs, which are preserved intact when the upload flow detects them.
 *
 * Phase-11 adds `coffeeImageUrl` — a personal image/GIF the user can pin
 * to the "Buy me a coffee" modal alongside the Pix key. Kept on the same
 * profile record because it's conceptually owned by the user, just like
 * the avatar and banner.
 */
export interface UserProfile {
  name: string
  avatarUrl?: string
  bannerUrl?: string
  /** Cropped image or GIF pinned to the Buy Me A Coffee modal. */
  coffeeImageUrl?: string
  /**
   * Phase-18 — private account flag. Controls whether visitors must
   * send a follow-request before seeing gated sections (Top Books,
   * Clubs, Insights). Defaults to false / undefined for public.
   */
  isPrivate?: boolean
  /** Phase-18 — current account email, editable from Settings. */
  email?: string
}

/**
 * Person / social entity used in the Followers and Following lists on the
 * profile view. Kept intentionally small so we can render hundreds with
 * the IntersectionObserver without paying for extra fields.
 */
export interface Person {
  id: string
  name: string
  role: "Profile" | "Artist"
  avatarUrl?: string
}

/**
 * MockUser
 *
 * Phase 10.1 — represents a discoverable user shown in the search dropdown
 * and rendered as a "public profile" when the visitor clicks through.
 *
 * The required subset (`id`, `name`, `avatarUrl`, `isFollowing`) matches
 * the spec. The optional fields power the richer public-profile view
 * (cover banner color, stats, nested followers/following + top books)
 * without forcing every mock entry to fill them in.
 */
export interface MockUser {
  id: string
  name: string
  avatarUrl?: string
  /** Short bio displayed under the name on the public profile. */
  bio?: string
  isFollowing: boolean
  followerCount: number
  followingCount: number
  /** Hex color used as the solid fill for the cover banner gradient. */
  coverColor?: string
  /** Nested data rendered on the public profile when available. */
  topBooks?: PDFDocument[]
  followers?: Person[]
  following?: Person[]
  /**
   * Phase-18 — private-account flag. When true AND `isFollowing` is
   * false, the public profile view swaps Top Books / Clubs / Insights
   * for a giant padlock card and the Follow button turns into
   * "Requested" on tap.
   */
  isPrivate?: boolean
  /**
   * Phase-18 — whether the current user has already sent a pending
   * follow-request to this private profile. Mutually exclusive with
   * `isFollowing`: requesting → approved flips `isRequested` back to
   * false and `isFollowing` to true (mocked locally for now).
   */
  isRequested?: boolean
}

/* -------------------------------------------------------------------------- */
/*                 Phase-21 — Mural de Insights (Drag & Drop)                 */
/* -------------------------------------------------------------------------- */

/**
 * Font families offered by the card editor. We intentionally keep
 * this to the three Tailwind built-ins (`font-sans`, `font-serif`,
 * `font-mono`) so typography is consistent across the app and we
 * never ship an extra web-font just for the Mural.
 */
export type InsightCardFont = "sans" | "serif" | "mono"

/**
 * InsightCardData
 *
 * One sticky-note on the Mural canvas. Phase-21 pivots the Cofre
 * from an auto-generated flashcard stream into a fully manual,
 * drag-and-drop board where the reader curates their own knowledge
 * graph. Position (`x` / `y`) is stored alongside the content so the
 * mural rehydrates exactly the way the user left it.
 */
export interface InsightCardData {
  id: string
  /** The body text of the insight. */
  content: string
  /**
   * Where the idea came from — free-form string so the user can
   * write "Livro: Hábitos Atômicos — p. 42", "Podcast X", "Chat com
   * fulano" etc. without being forced into a structured lookup.
   */
  source: string
  /**
   * FK to an `InsightCategory.id`. `null` means "Uncategorised" and
   * lets the mural keep rendering the card without forcing the user
   * to create a category up-front.
   */
  categoryId: string | null
  /** Id of the color picked from `INSIGHT_CARD_COLORS`. */
  colorId: string
  /** Font family for the card body. */
  font: InsightCardFont
  /** Absolute X position on the canvas, in px. */
  x: number
  /** Absolute Y position on the canvas, in px. */
  y: number
  createdAt: number
  updatedAt: number
}

/**
 * A user-defined category shown in the left panel of the mural.
 * Clicking one filters the canvas to only cards assigned to it.
 */
export interface InsightCategory {
  id: string
  name: string
  /** Optional accent hex — defaults to a neutral chip if absent. */
  color?: string
}

/**
 * Pastel palette tuned for the dark theme.
 *
 * Each swatch pairs a **muted** background with a **high-contrast**
 * foreground so body copy stays legible regardless of the chosen
 * font. Colors are intentionally low-saturation (avoid the "sticky
 * note" neon look) and we skip purple per the global design rules.
 *
 * The palette is exported as a readonly tuple so the editor can map
 * over it and the store can validate `colorId` against it.
 */
export const INSIGHT_CARD_COLORS = [
  { id: "slate", label: "Slate", bg: "#2f3e4d", fg: "#e4ecf3" },
  { id: "sage", label: "Sage", bg: "#3a4a3c", fg: "#e4ecdc" },
  { id: "rose", label: "Rose", bg: "#4a3232", fg: "#ecd9d9" },
  { id: "amber", label: "Amber", bg: "#4a3e2a", fg: "#ecd9b5" },
  { id: "teal", label: "Teal", bg: "#2b4542", fg: "#c4dedb" },
  { id: "neutral", label: "Neutral", bg: "#2b2b2b", fg: "#e4e4e4" },
] as const

export type InsightCardColorId = (typeof INSIGHT_CARD_COLORS)[number]["id"]

/** Resolve a color id to its swatch; falls back to `neutral` on misses. */
export function getInsightCardColor(id: string) {
  return (
    INSIGHT_CARD_COLORS.find((c) => c.id === id) ??
    INSIGHT_CARD_COLORS[INSIGHT_CARD_COLORS.length - 1]
  )
}

/**
 * Notification
 *
 * Phase 10.1 — minimal notification payload rendered in the bell popover.
 * `status` tracks the local decision (pending/accepted/declined) so the UI
 * can reflect the user's choice without removing the entry from the list.
 */
export interface Notification {
  id: string
  type: "follow-request" | "new-follower" | "system"
  userId: string
  userName: string
  userAvatar?: string
  /** Human-readable message; computed at render time when omitted. */
  message?: string
  createdAt: Date
  read: boolean
  status: "pending" | "accepted" | "declined"
}

/* -------------------------------------------------------------------------- */
/*                Phase-22 — Productivity Suite (Calendar + Routines)         */
/* -------------------------------------------------------------------------- */

/**
 * Stable ids for the six seeded event categories. Stored on each
 * `CalendarEvent` so the Agenda view + month grid can reconcile
 * icon, tag colour and label from a single lookup without pushing
 * redundant fields through the store.
 */
export type CalendarEventCategoryId =
  | "provas"
  | "trabalhos"
  | "aniversarios"
  | "afazeres"
  | "estudos"
  | "academia"

/**
 * Lucide icon name associated with a category. We keep the value as
 * a string (rather than the component itself) so the type layer
 * stays serialisable and the rendering component owns the
 * `icon-name → Component` mapping.
 */
export type CalendarCategoryIconName =
  | "ScrollText"
  | "Briefcase"
  | "Cake"
  | "ClipboardList"
  | "BookOpen"
  | "Dumbbell"

export interface CalendarEventCategory {
  id: CalendarEventCategoryId
  label: string
  /** Hex used both as the event pill tint and the dot in the month grid. */
  color: string
  /** Lucide icon name — resolved to a component in the UI layer. */
  icon: CalendarCategoryIconName
}

/**
 * Seeded category catalogue. Categories are immutable in this phase
 * (no user-defined categories yet) so we can export them as a
 * readonly tuple and key off id everywhere.
 *
 * Palette choices: each hex has been hand-picked so the foreground
 * label contrasts on both light (#ffffff) and dark (#0a0a0a) chip
 * backgrounds — the grid pills use bg-opacity/25 + full-colour text.
 */
export const CALENDAR_EVENT_CATEGORIES: readonly CalendarEventCategory[] = [
  { id: "provas", label: "Provas", color: "#ef4444", icon: "ScrollText" },
  { id: "trabalhos", label: "Trabalhos", color: "#f59e0b", icon: "Briefcase" },
  {
    id: "aniversarios",
    label: "Aniversários",
    color: "#ec4899",
    icon: "Cake",
  },
  { id: "afazeres", label: "Afazeres", color: "#6366f1", icon: "ClipboardList" },
  { id: "estudos", label: "Estudos", color: "#22c55e", icon: "BookOpen" },
  { id: "academia", label: "Academia", color: "#06b6d4", icon: "Dumbbell" },
] as const

/** Lookup helper — always returns a valid category (falls back to "afazeres"). */
export function getEventCategory(
  id: CalendarEventCategoryId
): CalendarEventCategory {
  return (
    CALENDAR_EVENT_CATEGORIES.find((c) => c.id === id) ??
    CALENDAR_EVENT_CATEGORIES[3]
  )
}

/**
 * One calendar entry on the Agenda.
 *
 * `date` is persisted as an ISO **calendar-day key** (`YYYY-MM-DD`) —
 * not a `Date` object — so we can index events by day via a plain
 * string map and avoid timezone drift when serialising. The UI
 * parses it back to a Date only at render time.
 */
export interface CalendarEvent {
  id: string
  title: string
  /** `YYYY-MM-DD` — the day the event lives on. Timezone-safe. */
  date: string
  category: CalendarEventCategoryId
  /**
   * Per-event accent colour. Defaults to the category colour when
   * missing. Letting the user override it gives the dots in the grid
   * a second axis of meaning (e.g. "prova de matemática" red vs
   * "prova de história" orange).
   */
  color?: string
  /** Optional longer note shown in the agenda's event detail row. */
  notes?: string
  createdAt: number
  updatedAt: number
}

/**
 * Palette for routine items. Six muted dark-theme swatches that
 * pair with the agenda categories without stepping on the
 * Insight Mural palette.
 */
export const ROUTINE_COLORS = [
  { id: "emerald", label: "Emerald", value: "#10b981" },
  { id: "sky", label: "Sky", value: "#38bdf8" },
  { id: "amber", label: "Amber", value: "#f59e0b" },
  { id: "rose", label: "Rose", value: "#f43f5e" },
  { id: "cyan", label: "Cyan", value: "#06b6d4" },
  { id: "slate", label: "Slate", value: "#94a3b8" },
] as const

export type RoutineColorId = (typeof ROUTINE_COLORS)[number]["id"]

/** Resolve a routine colour id to its hex; falls back to "slate". */
export function getRoutineColor(id: string): string {
  return (
    ROUTINE_COLORS.find((c) => c.id === id)?.value ??
    ROUTINE_COLORS[ROUTINE_COLORS.length - 1].value
  )
}

/**
 * A single habit / daily routine item.
 *
 * The completion state is **not** stored on the item — it lives in
 * `routineCompletions: Record<DateKey, Set<itemId>>` on the store so
 * the same item can be "done today" and "not done yesterday"
 * without the item owning a timeline of booleans. This also keeps
 * the CRUD on the item itself completely decoupled from the daily
 * check-off gesture.
 */
export interface DailyRoutineItem {
  id: string
  name: string
  colorId: RoutineColorId
  createdAt: number
  updatedAt: number
}

/* -------------------------------------------------------------------------- */
/*                            Genre definitions                               */
/* -------------------------------------------------------------------------- */

/**
 * Every literary genre shown in the sidebar. The list is authored here
 * (single source of truth) and the per-genre counts are derived at
 * render-time from the PDF list — see `useAppStore.genreCategories`.
 *
 * Ordered loosely by popularity so the list already looks sensible when
 * every bucket is empty.
 */
export const GENRE_DEFINITIONS = [
  { id: "fiction", name: "Fiction" },
  { id: "romance", name: "Romance" },
  { id: "technical", name: "Technical" },
  { id: "non-fiction", name: "Non-Fiction" },
  { id: "biography", name: "Biography" },
  { id: "science-fiction", name: "Science Fiction" },
  { id: "fantasy", name: "Fantasy" },
  { id: "mystery", name: "Mystery" },
  { id: "self-help", name: "Self-Help" },
  { id: "history", name: "History" },
  { id: "poetry", name: "Poetry" },
  { id: "philosophy", name: "Philosophy" },
] as const

export type GenreId = (typeof GENRE_DEFINITIONS)[number]["id"]

/* -------------------------------------------------------------------------- */
/*                     Phase-15 — Focus Mode / Book Clubs                     */
/* -------------------------------------------------------------------------- */

/**
 * One bar of the "Minutes read per day" chart on the Focus Dashboard.
 * Kept purposefully tiny — the dashboard does not need any more fidelity.
 */
export interface ReadingDay {
  /** 3-letter weekday label, pre-localised at mock-time (e.g. "Mon"). */
  label: string
  /** Minutes the user spent reading that day (0-180 typical range). */
  minutes: number
  /** Set on today's entry so the chart can accent it. */
  isToday?: boolean
}

/**
 * Mocked reading habits surfaced by the Focus Dashboard.
 * Single source of truth — the dashboard is purely presentational.
 */
export interface FocusStats {
  /** Consecutive days with ≥ 1 reading session. Drives the flame card. */
  streakDays: number
  /** Rolling average pages the user reads in an hour. */
  pagesPerHour: number
  /** Total minutes the user read today — shown as the big "today" number. */
  minutesToday: number
  /** Seven-day bar-chart series, oldest → newest. */
  weeklyMinutes: ReadingDay[]
}

/**
 * A member of a Book Club. Lightweight on purpose so the horizontal
 * member avatar strip can render dozens without paying for extra fields.
 */
export interface ClubMember {
  id: string
  name: string
  avatarUrl?: string
  /** Percent of the "book of the month" this member has read (0-100). */
  progress: number
}

/**
 * A single post in a club's discussion feed. When `whiteboardLink` is
 * set the post renders an attached "Whiteboard note" card below the
 * body text — the Phase-15 integration point with the Whiteboard page.
 */
export interface ClubPost {
  id: string
  authorId: string
  authorName: string
  authorAvatarUrl?: string
  body: string
  createdAt: Date
  /**
   * Optional mock link to a Whiteboard note. The Phase-15 spec asks for
   * a stylised link-card preview — we don't actually route anywhere yet.
   */
  whiteboardLink?: {
    title: string
    /** Short snippet of the note body — used as the card subtitle. */
    snippet: string
    /** ISO-ish date label shown on the card (e.g. "Apr 12"). */
    updatedAt: string
  }
}

/**
 * A Book Club room. Every club is owned by a single `creatorId`; only
 * that user sees admin affordances (Remove member, etc.) in the room.
 */
export interface BookClub {
  id: string
  name: string
  /** Square cover image (data URL or remote URL) rendered in the header. */
  coverUrl?: string
  /** Solid fallback when `coverUrl` is absent — mirrors MockUser.coverColor. */
  coverColor?: string
  /** Short subtitle: "Reading: The Midnight Library". */
  bookTitle: string
  /** Optional PDF id selected during creation (mock search). */
  bookId?: string
  /** The member who created the club — receives admin controls. */
  creatorId: string
  members: ClubMember[]
  posts: ClubPost[]
}

/** Resolves a genre id back to its human-readable label. */
export function getGenreLabel(id: GenreId | string | undefined): string {
  if (!id) return ""
  return (
    GENRE_DEFINITIONS.find((g) => g.id === id)?.name ??
    id.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
  )
}

/* -------------------------------------------------------------------------- */
/*                    Phase-25 — ConectIn (PKM / Second Brain)                */
/* -------------------------------------------------------------------------- */

/**
 * Keys for the curated set of lucide icons exposed in the ConectIn
 * personalisation popover. Keeping these as string literals (instead
 * of directly importing components) keeps the type layer free of JSX
 * and lets us persist the user's choice as plain JSON in localStorage.
 */
export type ConectInIconKey =
  | "file-text"
  | "folder"
  | "brain"
  | "book-open"
  | "lightbulb"
  | "target"
  | "code"
  | "database"
  | "cloud"
  | "tag"
  | "bookmark"
  | "zap"
  | "star"
  | "archive"
  | "link"
  | "pen-tool"
  | "hash"
  | "compass"

/**
 * Preset palette the ConectIn explorer surfaces when the user
 * personalises a folder or note. Values intentionally include our
 * brand rose (#FF77B5 / #FDA1CB) and a violet focal color to match
 * the rest of the app's dark aesthetic. `neutral` is the default and
 * renders as a muted dot on the graph (Obsidian-style).
 */
export const CONECTIN_COLORS = [
  { id: "neutral", value: "#a3a3a3" },
  { id: "rose", value: "#FF77B5" },
  { id: "soft-rose", value: "#FDA1CB" },
  { id: "violet", value: "#6840ff" },
  { id: "cyan", value: "#22d3ee" },
  { id: "emerald", value: "#22c55e" },
  { id: "amber", value: "#f59e0b" },
  { id: "red", value: "#ef4444" },
  { id: "magenta", value: "#d946ef" },
  { id: "lime", value: "#d9f99d" },
] as const

export type ConectInColorId = (typeof CONECTIN_COLORS)[number]["id"]

/**
 * A "Pasta" in the ConectIn file explorer. Folders can nest via
 * `parentId`. The root level is encoded as `parentId: null` so the
 * tree walker can render it with a single predicate.
 */
export interface ConectInFolder {
  id: string
  name: string
  parentId: string | null
  iconKey: ConectInIconKey
  color: string
  createdAt: number
}

/**
 * A Markdown "Nota" in ConectIn. `folderId: null` places the note at
 * the root. `content` is the raw markdown (wiki-links included); we
 * parse `[[Nome da Nota]]` on-the-fly inside the knowledge-graph
 * selector so we never have to keep the outlinks array in sync with
 * the editor.
 */
export interface ConectInNote {
  id: string
  name: string
  folderId: string | null
  content: string
  iconKey: ConectInIconKey
  color: string
  createdAt: number
  updatedAt: number
}

/**
 * A user-defined **graph group** (Obsidian-style "Grupos" panel).
 *
 * - `query` is free-text, but we parse the leading `path:"..."` /
 *   `path:...` token to match a note's folder-chain. Any other
 *   content in the string is treated as a human-readable tag and is
 *   ignored by the matcher. Empty queries match *no* notes (the
 *   group becomes a pure label until filled in).
 * - `color` is what every matching node adopts on the graph canvas
 *   (overriding the note's own colour and its folder's colour). This
 *   is the primary mechanism users expect when they say
 *   "make everything in *Anotações* yellow".
 * - Groups are ordered — the first match wins, mirroring Obsidian.
 *   This keeps semantics predictable when queries overlap.
 */
export interface ConectInGraphGroup {
  id: string
  query: string
  color: string
  createdAt: number
}
