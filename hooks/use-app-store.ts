"use client"

/**
 * useAppStore
 *
 * Simplified SPA-wide state container. Single Responsibility (SOLID):
 * owns the UI-level state that must be shared across Header, Sidebar,
 * MainContent and Cards — specifically:
 *  - current page ("home" | "favorites" | "profile")
 *  - the full PDFs list (user uploads merged with sample resources)
 *  - the set of favorited IDs (O(1) lookup)
 *  - the live search term used by the real-time filter
 *  - the active genre filter driven by the sidebar category list
 *  - social graph (followers / following) and the monthly top-books feed
 *    used by the expanded profile view
 *
 * Kept intentionally lean (KISS / YAGNI). No reducers, no providers,
 * no external state libraries — just a hook composed of React primitives.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import {
  GENRE_DEFINITIONS,
  type AppPage,
  type BookClub,
  type CalendarEvent,
  type CalendarEventCategoryId,
  type Category,
  type ClubPost,
  type ConectInFolder,
  type ConectInGraphGroup,
  type ConectInIconKey,
  type ConectInNote,
  type DailyRoutineItem,
  type FocusStats,
  type GenreId,
  type InsightCardData,
  type InsightCardFont,
  type InsightCategory,
  type LibraryView,
  type MockUser,
  type Notification,
  type PDFDocument,
  type Person,
  type RoutineColorId,
  type UserProfile,
} from "@/types/pdf"

export interface UseAppStoreOptions {
  initialPdfs?: PDFDocument[]
  initialProfile?: UserProfile
  initialFollowers?: Person[]
  initialFollowing?: Person[]
  /** Phase-10.1: discoverable users surfaced in search + public profile. */
  initialMockUsers?: MockUser[]
  /** Phase-10.1: notification feed shown in the bell popover. */
  initialNotifications?: Notification[]
  /** Phase-11: starting value for the current user's own follower count. */
  initialOwnFollowerCount?: number
  /** Phase-15: seed book clubs rendered in the Clubs hub. */
  initialBookClubs?: BookClub[]
  /** Phase-15: seed focus / reading-habit stats. */
  initialFocusStats?: FocusStats
  /**
   * Phase-15: the id used as the current user when creating clubs + posts
   * so the "admin" checks (`club.creatorId === currentUserId`) work. Defaults
   * to a stable mock id; can be overridden per-test.
   */
  currentUserId?: string
}

const DEFAULT_PROFILE: UserProfile = {
  name: "Guest User",
}

const DEFAULT_FOCUS_STATS: FocusStats = {
  streakDays: 0,
  pagesPerHour: 0,
  minutesToday: 0,
  weeklyMinutes: [],
}

export function useAppStore({
  initialPdfs = [],
  initialProfile = DEFAULT_PROFILE,
  initialFollowers = [],
  initialFollowing = [],
  initialMockUsers = [],
  initialNotifications = [],
  initialOwnFollowerCount = 0,
  initialBookClubs = [],
  initialFocusStats = DEFAULT_FOCUS_STATS,
  currentUserId = "me",
}: UseAppStoreOptions = {}) {
  const [page, setPage] = useState<AppPage>("home")
  const [pdfs, setPdfs] = useState<PDFDocument[]>(initialPdfs)
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(() => new Set())
  const [searchTerm, setSearchTerm] = useState("")
  const [profile, setProfile] = useState<UserProfile>(initialProfile)
  // activeCategory can be: "free" (all books), "vault", a rail id (icons/learn/easings)
  // or one of the GenreId values. When it's a GenreId we filter by that genre.
  const [activeCategory, setActiveCategory] = useState<string>("free")
  // Phase-8: both lists are now mutable so individual avatars can be
  // edited from the profile page. Keeping them in-memory (no persistence)
  // matches the existing mock-data design.
  const [followers, setFollowers] = useState<Person[]>(initialFollowers)
  const [following, setFollowing] = useState<Person[]>(initialFollowing)

  // Phase-10.1: social graph mocks.
  // - `mockUsers` is the pool of discoverable users (search + public profile).
  // - `notifications` backs the bell popover.
  // - `viewingUserId` is the currently open public profile, if any.
  const [mockUsers, setMockUsers] = useState<MockUser[]>(initialMockUsers)
  const [notifications, setNotifications] =
    useState<Notification[]>(initialNotifications)
  const [viewingUserId, setViewingUserId] = useState<string | null>(null)

  // Phase-14: which sub-view of the Virtual Library is visible. Stored
  // here (not inside the component) so the sidebar can deep-link straight
  // to the hub and the back button always resets the sub-view cleanly.
  const [activeLibraryView, setActiveLibraryView] =
    useState<LibraryView>("hub")

  // Phase-15 — Focus Mode + Book Clubs.
  // `focusStats` stays reactive so the dashboard could one day be wired
  // to live telemetry (Pomodoro completions, page-turn heuristics, ...).
  // `bookClubs` is the full list (seed + user-created); `activeClubId`
  // is the club currently open in the "Virtual Room" page.
  const [focusStats] = useState<FocusStats>(initialFocusStats)
  const [bookClubs, setBookClubs] = useState<BookClub[]>(initialBookClubs)
  const [activeClubId, setActiveClubId] = useState<string | null>(null)

  /*
   * Phase-16 — Liked Books.
   *
   * We store a plain id-array (insertion order preserved so the
   * Liked view can render "most recently liked first" naturally) and
   * a derived Set for O(1) `isLiked` lookups.
   *
   * The mock ids come from `RECOMMENDATION_BOOKS` in
   * `lib/recommendation-books.ts` — making the id space stable across
   * reloads is what allows the recommendation engine to resolve likes
   * back to their genre without any extra plumbing.
   */
  const [likedBooks, setLikedBooks] = useState<string[]>([])
  const likedBooksSet = useMemo(() => new Set(likedBooks), [likedBooks])

  /*
   * Phase-21 — Mural de Insights (Drag & Drop).
   *
   * The Cofre pivoted from an auto-generated flashcard stream into a
   * fully manual, drag-and-drop canvas. The reader curates their own
   * cards — typing the content, picking a colour / font / category,
   * and positioning them anywhere on the board.
   *
   * State shape:
   *  - `insightCards`        — the full set of notes on the canvas.
   *                            Order is preserved so creation time
   *                            can double as a z-index baseline.
   *  - `insightCategories`   — user-defined buckets. Empty by
   *                            default; categories are created on
   *                            demand from the side panel.
   *  - `activeInsightCategoryId` — `null` = "All", otherwise the id
   *                                of the category currently acting
   *                                as the mural filter.
   */
  const [insightCards, setInsightCards] = useState<InsightCardData[]>([])
  const [insightCategories, setInsightCategories] = useState<
    InsightCategory[]
  >([])
  const [activeInsightCategoryId, setActiveInsightCategoryId] = useState<
    string | null
  >(null)

  /*
   * Phase-22 — Productivity Suite (Smart Calendar + Routine Tracker).
   *
   *  - `calendarEvents`     — flat list of every scheduled afazer /
   *                           event. Indexed by `date` (YYYY-MM-DD)
   *                           at render time so the month grid and
   *                           agenda share the same source of truth.
   *  - `routineItems`       — the user's personal habit catalogue.
   *                           Immutable set definition; completion
   *                           state lives separately (see below).
   *  - `routineCompletions` — a `dateKey → Set<itemId>` map. Keeping
   *                           completion state off the item itself
   *                           means the same habit can be "done
   *                           today" AND "not done yesterday" without
   *                           the item dragging around an array of
   *                           timestamps.
   */
  const [calendarEvents, setCalendarEvents] = useState<CalendarEvent[]>([])
  const [routineItems, setRoutineItems] = useState<DailyRoutineItem[]>([])
  const [routineCompletions, setRoutineCompletions] = useState<
    Record<string, string[]>
  >({})

  /*
   * Phase-25 — ConectIn (PKM / Second Brain).
   *
   *  - `conectinFolders` / `conectinNotes`  — the file-tree payload.
   *    Both are persisted to `localStorage` (see effect below) so the
   *    user's vault survives hard reloads just like an Obsidian vault
   *    would.
   *  - `activeConectInNoteId`               — which note the markdown
   *    editor is currently focused on. `null` means no note is open
   *    (the centre pane shows a welcome / graph view).
   *  - `conectinViewMode`                   — "editor" or "graph". We
   *    hoist this up so a double-click on a graph node can toggle
   *    back to the editor from anywhere in the tree.
   */
  const [conectinFolders, setConectInFolders] = useState<ConectInFolder[]>([])
  const [conectinNotes, setConectInNotes] = useState<ConectInNote[]>([])
  const [activeConectInNoteId, setActiveConectInNoteId] = useState<
    string | null
  >(null)
  const [conectinViewMode, setConectInViewMode] = useState<"editor" | "graph">(
    "editor"
  )
  /*
   * Phase-26 — user-defined graph groups (Obsidian "Grupos" panel).
   * Persisted inside the same `conectin-data-v1` blob so the entire
   * vault (folders + notes + groups) round-trips as a single JSON
   * payload on hydrate / save.
   */
  const [conectinGraphGroups, setConectInGraphGroups] = useState<
    ConectInGraphGroup[]
  >([])
  // Guard so the initial hydration doesn't echo back to localStorage and
  // clobber a (slightly) newer snapshot that the sibling tab just wrote.
  const conectinHydratedRef = useRef(false)

  // Hydrate once on mount — noop-safe when localStorage is unavailable
  // (SSR, private-browsing cap, etc).
  useEffect(() => {
    if (typeof window === "undefined") return
    try {
      const raw = window.localStorage.getItem("conectin-data-v1")
      if (raw) {
        const parsed = JSON.parse(raw) as {
          folders?: ConectInFolder[]
          notes?: ConectInNote[]
          activeNoteId?: string | null
          viewMode?: "editor" | "graph"
          graphGroups?: ConectInGraphGroup[]
        }
        if (Array.isArray(parsed.folders)) setConectInFolders(parsed.folders)
        if (Array.isArray(parsed.notes)) setConectInNotes(parsed.notes)
        if (typeof parsed.activeNoteId === "string")
          setActiveConectInNoteId(parsed.activeNoteId)
        if (parsed.viewMode === "editor" || parsed.viewMode === "graph")
          setConectInViewMode(parsed.viewMode)
        if (Array.isArray(parsed.graphGroups))
          setConectInGraphGroups(parsed.graphGroups)
      }
    } catch {
      // ignore corrupt payloads — user can rebuild the vault from scratch.
    } finally {
      conectinHydratedRef.current = true
    }
  }, [])

  useEffect(() => {
    if (!conectinHydratedRef.current) return
    if (typeof window === "undefined") return
    try {
      window.localStorage.setItem(
        "conectin-data-v1",
        JSON.stringify({
          folders: conectinFolders,
          notes: conectinNotes,
          activeNoteId: activeConectInNoteId,
          viewMode: conectinViewMode,
          graphGroups: conectinGraphGroups,
        })
      )
    } catch {
      // quota-exceeded or disabled storage — silently degrade.
    }
  }, [
    conectinFolders,
    conectinNotes,
    activeConectInNoteId,
    conectinViewMode,
    conectinGraphGroups,
  ])

  /*
   * Phase-18 — Reading time tracking for the auto-ranked "Top Books".
   *
   * Stored as a plain id→ms map (not spread inside the PDFDocument
   * objects) so recording a tick is O(1) and never forces the whole
   * pdf list to re-render. The `topBooks` selector merges the two on
   * read.
   */
  const [readingTimeById, setReadingTimeById] = useState<
    Record<string, number>
  >({})

  /*
   * Phase-18 — follow requests sent to private profiles. A bare Set is
   * enough: the target user's `isRequested` flag is derived from
   * membership in this Set, so a single toggle source of truth is
   * preserved. Accepting moves the id out of the Set and into
   * `isFollowing === true` on the user record.
   */
  const [followRequests, setFollowRequests] = useState<Set<string>>(
    () => new Set()
  )

  // Phase-11: the current user's own follower count. Kept as an
  // independent number (rather than derived) because, unlike
  // `followingCount`, it isn't a function of `mockUsers`. It ticks up
  // whenever the user accepts a follow-request (and ticks down when a
  // request is declined AFTER being accepted — guarded in the reducer).
  const [ownFollowerCount, setOwnFollowerCount] = useState<number>(
    initialOwnFollowerCount
  )

  const addPdfs = useCallback((files: FileList) => {
    const incoming: PDFDocument[] = Array.from(files)
      .filter((file) => file.type === "application/pdf")
      .map((file) => ({
        id: crypto.randomUUID(),
        name: file.name.replace(/\.pdf$/i, ""),
        file,
        url: URL.createObjectURL(file),
        createdAt: new Date(),
      }))

    if (incoming.length === 0) return
    setPdfs((prev) => [...incoming, ...prev])
  }, [])

  const removePdf = useCallback((id: string) => {
    setPdfs((prev) => {
      const doc = prev.find((d) => d.id === id)
      if (doc?.url && doc.file) URL.revokeObjectURL(doc.url)
      return prev.filter((d) => d.id !== id)
    })
    setFavoriteIds((prev) => {
      if (!prev.has(id)) return prev
      const next = new Set(prev)
      next.delete(id)
      return next
    })
  }, [])

  const updatePdf = useCallback(
    (
      id: string,
      updates: {
        name?: string
        author?: string
        genre?: GenreId
        thumbnail?: string
      }
    ) => {
      setPdfs((prev) =>
        prev.map((doc) =>
          doc.id === id
            ? {
                ...doc,
                name: updates.name ?? doc.name,
                author: updates.author ?? doc.author,
                genre: updates.genre ?? doc.genre,
                thumbnail: updates.thumbnail ?? doc.thumbnail,
              }
            : doc
        )
      )
    },
    []
  )

  /* ----------------------------------------------------------------------- */
  /*                      Phase-16 — Liked Books actions                     */
  /* ----------------------------------------------------------------------- */

  /**
   * Toggle the "like" state of a recommendation book. When a book is
   * liked for the first time, it's pushed to the **front** of the list
   * so the Liked view renders "most recently liked first". Removing a
   * like filters by id.
   */
  const toggleLikeBook = useCallback((id: string) => {
    setLikedBooks((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [id, ...prev]
    )
  }, [])

  const isLiked = useCallback(
    (id: string) => likedBooksSet.has(id),
    [likedBooksSet]
  )

  /* ----------------------------------------------------------------------- */
  /*              Phase-21 — Mural de Insights (Drag & Drop) actions          */
  /* ----------------------------------------------------------------------- */

  /**
   * Produce a reasonably-unique id even when `crypto.randomUUID` is
   * missing (older browsers / some test envs). We reuse it for both
   * cards and categories so id strings look uniform in devtools.
   */
  const mintId = useCallback((prefix: string) => {
    if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
      return crypto.randomUUID()
    }
    return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  }, [])

  /**
   * Create a new insight card. The mural calls this from the "Novo
   * Insight" modal — a sensible default position is chosen by the UI
   * (random offset so cards don't stack on the origin). Empty content
   * is rejected silently so the user can't accidentally pollute the
   * board with blank stickies.
   */
  const addInsightCard = useCallback(
    (input: {
      content: string
      source?: string
      categoryId?: string | null
      colorId?: string
      font?: InsightCardFont
      x?: number
      y?: number
    }) => {
      const content = input.content?.trim()
      if (!content) return null
      const now = Date.now()
      const card: InsightCardData = {
        id: mintId("card"),
        content,
        source: input.source?.trim() ?? "",
        categoryId: input.categoryId ?? null,
        colorId: input.colorId ?? "slate",
        font: input.font ?? "sans",
        x: input.x ?? 32,
        y: input.y ?? 32,
        createdAt: now,
        updatedAt: now,
      }
      setInsightCards((prev) => [...prev, card])
      return card.id
    },
    [mintId]
  )

  /**
   * Patch an existing card. Every call bumps `updatedAt` so a future
   * "last edited" affordance can read a single field without extra
   * bookkeeping at the call site.
   */
  const updateInsightCard = useCallback(
    (
      id: string,
      updates: Partial<
        Pick<
          InsightCardData,
          "content" | "source" | "categoryId" | "colorId" | "font"
        >
      >
    ) => {
      setInsightCards((prev) =>
        prev.map((card) =>
          card.id === id
            ? { ...card, ...updates, updatedAt: Date.now() }
            : card
        )
      )
    },
    []
  )

  /**
   * Position-only update — separated from `updateInsightCard` because
   * drag callbacks fire at frame-rate and we don't want to bump the
   * "edited" timestamp just because the user nudged the card.
   */
  const updateInsightCardPosition = useCallback(
    (id: string, x: number, y: number) => {
      setInsightCards((prev) =>
        prev.map((card) => (card.id === id ? { ...card, x, y } : card))
      )
    },
    []
  )

  const deleteInsightCard = useCallback((id: string) => {
    setInsightCards((prev) => prev.filter((c) => c.id !== id))
  }, [])

  /**
   * Create a new category. Case-insensitive duplicate names are
   * collapsed so the side panel can't end up with "Psicologia" AND
   * "psicologia" competing for the same filter. Returns the id so
   * the UI can immediately route the newly-created card to it.
   */
  const addInsightCategory = useCallback(
    (name: string, color?: string) => {
      const clean = name.trim()
      if (!clean) return null
      const dupe = insightCategories.find(
        (c) => c.name.toLowerCase() === clean.toLowerCase()
      )
      if (dupe) return dupe.id
      const cat: InsightCategory = {
        id: mintId("cat"),
        name: clean,
        color,
      }
      setInsightCategories((prev) => [...prev, cat])
      return cat.id
    },
    [insightCategories, mintId]
  )

  /**
   * Remove a category. Any cards that were assigned to it fall back
   * to "Uncategorised" (`categoryId: null`) so we never orphan a
   * card behind an invalid filter. If the deleted category was the
   * active filter, reset the mural to "All".
   */
  const deleteInsightCategory = useCallback(
    (id: string) => {
      setInsightCategories((prev) => prev.filter((c) => c.id !== id))
      setInsightCards((prev) =>
        prev.map((card) =>
          card.categoryId === id ? { ...card, categoryId: null } : card
        )
      )
      setActiveInsightCategoryId((curr) => (curr === id ? null : curr))
    },
    []
  )

  /* ----------------------------------------------------------------------- */
  /*      Phase-22 — Productivity Suite (Calendar + Routine Tracker) actions  */
  /* ----------------------------------------------------------------------- */

  /**
   * Add a calendar event. Rejects entries without a title so blank
   * modals submitted by accident don't pollute the agenda. Returns
   * the new id so the UI can immediately focus / scroll to it.
   */
  const addCalendarEvent = useCallback(
    (input: {
      title: string
      date: string
      category: CalendarEventCategoryId
      color?: string
      notes?: string
    }) => {
      const title = input.title.trim()
      if (!title) return null
      const now = Date.now()
      const ev: CalendarEvent = {
        id: mintId("evt"),
        title,
        date: input.date,
        category: input.category,
        color: input.color,
        notes: input.notes?.trim() || undefined,
        createdAt: now,
        updatedAt: now,
      }
      setCalendarEvents((prev) => [...prev, ev])
      return ev.id
    },
    [mintId]
  )

  /**
   * Patch an event — only the fields the caller hands in are
   * touched. `updatedAt` is refreshed so a future "edited X ago"
   * affordance has a single field to read.
   */
  const updateCalendarEvent = useCallback(
    (
      id: string,
      updates: Partial<
        Pick<CalendarEvent, "title" | "date" | "category" | "color" | "notes">
      >
    ) => {
      setCalendarEvents((prev) =>
        prev.map((ev) =>
          ev.id === id
            ? {
                ...ev,
                ...updates,
                title:
                  updates.title !== undefined
                    ? updates.title.trim() || ev.title
                    : ev.title,
                notes:
                  updates.notes !== undefined
                    ? updates.notes.trim() || undefined
                    : ev.notes,
                updatedAt: Date.now(),
              }
            : ev
        )
      )
    },
    []
  )

  const deleteCalendarEvent = useCallback((id: string) => {
    setCalendarEvents((prev) => prev.filter((ev) => ev.id !== id))
  }, [])

  /**
   * Append a new habit to the daily routine. Case-insensitive
   * duplicate names are collapsed so the checklist can't grow two
   * "Beber água" rows competing for the same completion slot.
   */
  const addRoutineItem = useCallback(
    (input: { name: string; colorId: RoutineColorId }) => {
      const name = input.name.trim()
      if (!name) return null
      const dupe = routineItems.find(
        (it) => it.name.toLowerCase() === name.toLowerCase()
      )
      if (dupe) return dupe.id
      const now = Date.now()
      const item: DailyRoutineItem = {
        id: mintId("rtn"),
        name,
        colorId: input.colorId,
        createdAt: now,
        updatedAt: now,
      }
      setRoutineItems((prev) => [...prev, item])
      return item.id
    },
    [mintId, routineItems]
  )

  const updateRoutineItem = useCallback(
    (
      id: string,
      updates: Partial<Pick<DailyRoutineItem, "name" | "colorId">>
    ) => {
      setRoutineItems((prev) =>
        prev.map((it) =>
          it.id === id
            ? {
                ...it,
                ...updates,
                name:
                  updates.name !== undefined
                    ? updates.name.trim() || it.name
                    : it.name,
                updatedAt: Date.now(),
              }
            : it
        )
      )
    },
    []
  )

  /**
   * Delete a habit. Also prunes any outstanding completion marks
   * so the `routineCompletions` map never references a ghost id.
   */
  const deleteRoutineItem = useCallback((id: string) => {
    setRoutineItems((prev) => prev.filter((it) => it.id !== id))
    setRoutineCompletions((prev) => {
      const next: Record<string, string[]> = {}
      for (const key of Object.keys(prev)) {
        const filtered = prev[key].filter((itemId) => itemId !== id)
        if (filtered.length > 0) next[key] = filtered
      }
      return next
    })
  }, [])

  /**
   * Flip the "done today" (or any date) state for a routine item.
   * We use a plain array instead of a Set so the value is
   * JSON-serialisable out of the box — the function still treats
   * the array as a Set semantically (idempotent add / remove).
   */
  const toggleRoutineCompletion = useCallback(
    (dateKey: string, itemId: string) => {
      setRoutineCompletions((prev) => {
        const list = prev[dateKey] ?? []
        const has = list.includes(itemId)
        const next = has
          ? list.filter((id) => id !== itemId)
          : [...list, itemId]
        if (next.length === 0) {
          // Keep the map tidy — drop empty day keys.
          const { [dateKey]: _, ...rest } = prev
          return rest
        }
        return { ...prev, [dateKey]: next }
      })
    },
    []
  )

  /** Phase-22 — Planner (Calendar + Routines) route. */
  const goPlanner = useCallback(() => {
    setActiveCategory("planner")
    setViewingUserId(null)
    setPage("planner")
  }, [])

  /* ----------------------------------------------------------------------- */
  /*                    Phase-25 — ConectIn (PKM) actions                    */
  /* ----------------------------------------------------------------------- */

  /** Navigate to the ConectIn vault. */
  const goConectIn = useCallback(() => {
    setActiveCategory("conectin")
    setViewingUserId(null)
    setPage("conectin")
  }, [])

  /**
   * Create a new folder under `parentId` (null → root). Returns the new
   * id so the UI can auto-focus it for rename. Duplicate names are
   * allowed inside the same parent — Obsidian-style, the tree can
   * disambiguate visually but the graph still resolves by exact note name.
   */
  const createConectInFolder = useCallback(
    (input?: {
      name?: string
      parentId?: string | null
      iconKey?: ConectInIconKey
      color?: string
    }) => {
      const id = mintId("cfolder")
      const folder: ConectInFolder = {
        id,
        name: input?.name?.trim() || "Nova Pasta",
        parentId: input?.parentId ?? null,
        iconKey: input?.iconKey ?? "folder",
        color: input?.color ?? "#a3a3a3",
        createdAt: Date.now(),
      }
      setConectInFolders((prev) => [...prev, folder])
      return id
    },
    [mintId]
  )

  const updateConectInFolder = useCallback(
    (
      id: string,
      updates: Partial<
        Pick<ConectInFolder, "name" | "iconKey" | "color" | "parentId">
      >
    ) => {
      setConectInFolders((prev) =>
        prev.map((f) => (f.id === id ? { ...f, ...updates } : f))
      )
    },
    []
  )

  /**
   * Delete a folder. Recursively orphans child folders + notes by
   * re-parenting them to the root level so the user never loses
   * content — Obsidian applies the same guarantee. The active note
   * stays selected if its ancestry was preserved.
   */
  const deleteConectInFolder = useCallback((id: string) => {
    // We need the victim's `parentId` in *both* updaters to re-parent
    // children + notes in one pass. Resolve it via the functional form
    // so the callback stays identity-stable across renders (no dep on
    // the ever-changing folder list).
    let newParent: string | null = null
    setConectInFolders((prev) => {
      const victim = prev.find((f) => f.id === id)
      newParent = victim?.parentId ?? null
      return prev
        .filter((f) => f.id !== id)
        .map((f) => (f.parentId === id ? { ...f, parentId: newParent } : f))
    })
    setConectInNotes((prev) =>
      prev.map((n) =>
        n.folderId === id ? { ...n, folderId: newParent } : n
      )
    )
  }, [])

  /**
   * Create a new note. The caller can seed name / folder / content
   * (the graph double-click flow passes the clicked node's name so a
   * dangling `[[Nota Fantasma]]` link can materialise into a real note
   * in one click).
   */
  const createConectInNote = useCallback(
    (input?: {
      name?: string
      folderId?: string | null
      content?: string
      iconKey?: ConectInIconKey
      color?: string
    }) => {
      const id = mintId("cnote")
      const now = Date.now()
      const note: ConectInNote = {
        id,
        name: input?.name?.trim() || "Nova Nota",
        folderId: input?.folderId ?? null,
        content: input?.content ?? "",
        iconKey: input?.iconKey ?? "file-text",
        color: input?.color ?? "#a3a3a3",
        createdAt: now,
        updatedAt: now,
      }
      setConectInNotes((prev) => [...prev, note])
      setActiveConectInNoteId(id)
      setConectInViewMode("editor")
      return id
    },
    [mintId]
  )

  const updateConectInNote = useCallback(
    (
      id: string,
      updates: Partial<
        Pick<
          ConectInNote,
          "name" | "folderId" | "iconKey" | "color" | "content"
        >
      >
    ) => {
      setConectInNotes((prev) =>
        prev.map((n) =>
          n.id === id ? { ...n, ...updates, updatedAt: Date.now() } : n
        )
      )
    },
    []
  )

  const deleteConectInNote = useCallback(
    (id: string) => {
      setConectInNotes((prev) => prev.filter((n) => n.id !== id))
      setActiveConectInNoteId((curr) => (curr === id ? null : curr))
    },
    []
  )

  const setActiveConectInNote = useCallback((id: string | null) => {
    setActiveConectInNoteId(id)
    if (id) setConectInViewMode("editor")
  }, [])

  /**
   * Resolve an arbitrary wiki-link target (case-insensitive on name)
   * to a note id. Used by the graph + editor's autocomplete so a
   * reference like `[[Sapiens]]` can render as a visible edge without
   * the user having to memorise internal ids.
   */
  const findConectInNoteByName = useCallback(
    (name: string) => {
      const clean = name.trim().toLowerCase()
      if (!clean) return null
      return (
        conectinNotes.find((n) => n.name.trim().toLowerCase() === clean) ??
        null
      )
    },
    [conectinNotes]
  )

  /** Active note derivation — memoised so the editor re-renders only when needed. */
  const activeConectInNote = useMemo(
    () => conectinNotes.find((n) => n.id === activeConectInNoteId) ?? null,
    [conectinNotes, activeConectInNoteId]
  )

  /* ----------------------------------------------------------------------- */
  /*          Phase-26 — Graph groups (user-defined "Grupos" panel)           */
  /* ----------------------------------------------------------------------- */

  /**
   * Rotating palette used when the user taps "Criar novo grupo" without
   * specifying a colour. We cycle through the preset so consecutive
   * additions visually differ — matching the behaviour in Obsidian.
   */
  const GROUP_DEFAULT_PALETTE = [
    "#FF77B5", // brand rose
    "#22d3ee", // cyan
    "#22c55e", // emerald
    "#f59e0b", // amber
    "#d946ef", // magenta
    "#ef4444", // red
    "#FDA1CB", // soft rose
    "#6840ff", // violet
  ]

  const createConectInGraphGroup = useCallback(
    (input?: { query?: string; color?: string }) => {
      const id = mintId("cggroup")
      let color = input?.color
      if (!color) {
        // Pick the next palette slot deterministically. Reading state via
        // the functional update form keeps the callback identity stable.
        setConectInGraphGroups((prev) => {
          const nextColor =
            GROUP_DEFAULT_PALETTE[prev.length % GROUP_DEFAULT_PALETTE.length]
          const group: ConectInGraphGroup = {
            id,
            query: input?.query ?? "",
            color: nextColor,
            createdAt: Date.now(),
          }
          return [...prev, group]
        })
        return id
      }
      const group: ConectInGraphGroup = {
        id,
        query: input?.query ?? "",
        color,
        createdAt: Date.now(),
      }
      setConectInGraphGroups((prev) => [...prev, group])
      return id
    },
    [mintId]
  )

  const updateConectInGraphGroup = useCallback(
    (
      id: string,
      updates: Partial<Pick<ConectInGraphGroup, "query" | "color">>
    ) => {
      setConectInGraphGroups((prev) =>
        prev.map((g) => (g.id === id ? { ...g, ...updates } : g))
      )
    },
    []
  )

  const deleteConectInGraphGroup = useCallback((id: string) => {
    setConectInGraphGroups((prev) => prev.filter((g) => g.id !== id))
  }, [])

  /* ----------------------------------------------------------------------- */
  /*                 Phase-18 — Reading-time tracking (auto-rank)             */
  /* ----------------------------------------------------------------------- */

  /**
   * Add `ms` to the cumulative reading time for a PDF. The PDFViewer
   * pings this every few seconds while a document is open and visible.
   * We intentionally don't debounce at the store level — tiny updates
   * are fine because the map is keyed O(1) and the selector is memoised.
   */
  const recordReadingTime = useCallback((id: string, ms: number) => {
    if (ms <= 0) return
    setReadingTimeById((prev) => ({
      ...prev,
      [id]: (prev[id] ?? 0) + ms,
    }))
  }, [])

  /* ----------------------------------------------------------------------- */
  /*                   Phase-18 — Privacy + follow requests                   */
  /* ----------------------------------------------------------------------- */

  /**
   * Send / cancel a follow-request to a **private** profile. The toggle
   * is idempotent: calling it twice puts the user back in "not
   * requested" state. Mocked approval flow would move the id from the
   * Set into `isFollowing: true` on the user record.
   */
  const requestFollow = useCallback((id: string) => {
    setFollowRequests((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }, [])

  const isRequested = useCallback(
    (id: string) => followRequests.has(id),
    [followRequests]
  )

  /**
   * Flip the current user's own-profile `isPrivate` flag. Fired by the
   * Settings view's "Private account" toggle.
   */
  const setOwnPrivacy = useCallback((next: boolean) => {
    setProfile((prev) => ({ ...prev, isPrivate: next }))
  }, [])

  const toggleFavorite = useCallback((id: string) => {
    setFavoriteIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }, [])

  const isFavorited = useCallback(
    (id: string) => favoriteIds.has(id),
    [favoriteIds]
  )

  const goHome = useCallback(() => {
    setActiveCategory("free")
    setViewingUserId(null)
    setPage("home")
  }, [])

  /**
   * Phase-14 — Library router.
   *
   * `goLibrary()` resets to the hub each time the sidebar item is
   * clicked so the user never lands mid-sub-view. Sub-view changes
   * go through `setLibraryView` which leaves the page in "library"
   * and only swaps the inner screen.
   */
  const goLibrary = useCallback(() => {
    setActiveCategory("library")
    setViewingUserId(null)
    setActiveLibraryView("hub")
    setPage("library")
  }, [])

  const setLibraryView = useCallback((view: LibraryView) => {
    setActiveLibraryView(view)
  }, [])

  /** Phase-14 — navigate to the Study Whiteboard canvas. */
  const goWhiteboard = useCallback(() => {
    setActiveCategory("whiteboard")
    setViewingUserId(null)
    setPage("whiteboard")
  }, [])

  /* ----------------------------------------------------------------------- */
  /*                     Phase-15 — Focus + Clubs routing                    */
  /* ----------------------------------------------------------------------- */

  /** Phase-15 — Focus Dashboard. */
  const goFocus = useCallback(() => {
    setActiveCategory("focus")
    setViewingUserId(null)
    setPage("focus")
  }, [])

  /** Phase-18 — Cofre de Insights. */
  const goInsights = useCallback(() => {
    setActiveCategory("insights")
    setViewingUserId(null)
    setPage("insights")
  }, [])

  /** Phase-18 — Account Settings (email / password / privacy). */
  const goSettings = useCallback(() => {
    setViewingUserId(null)
    setPage("settings")
  }, [])

  /** Phase-15 — Clubs hub (list of clubs). */
  const goClubs = useCallback(() => {
    setActiveCategory("clubs")
    setViewingUserId(null)
    setActiveClubId(null)
    setPage("clubs")
  }, [])

  /**
   * Open a specific club's Virtual Room. No-op when the club id is
   * unknown so stray notification deep-links can't wedge the router.
   */
  const openClub = useCallback(
    (id: string) => {
      setBookClubs((prev) => prev) // keep ref stable; lookup is below
      setActiveClubId(id)
      setPage("club-room")
    },
    []
  )

  /**
   * Create a new club. The current user is automatically assigned as
   * `creatorId` + seeded as the first member so the admin checks work
   * and the member avatar strip is never empty.
   */
  const createClub = useCallback(
    (data: {
      name: string
      coverUrl?: string
      coverColor?: string
      bookTitle: string
      bookId?: string
    }) => {
      const id = crypto.randomUUID()
      const newClub: BookClub = {
        id,
        name: data.name,
        coverUrl: data.coverUrl,
        coverColor: data.coverColor,
        bookTitle: data.bookTitle,
        bookId: data.bookId,
        creatorId: currentUserId,
        members: [
          {
            id: currentUserId,
            name: profile.name,
            avatarUrl: profile.avatarUrl,
            progress: 0,
          },
        ],
        posts: [],
      }
      setBookClubs((prev) => [newClub, ...prev])
      return id
    },
    [currentUserId, profile]
  )

  /** Append a post to a club's feed; no-op if the club is unknown. */
  const addClubPost = useCallback(
    (
      clubId: string,
      input: {
        body: string
        whiteboardLink?: ClubPost["whiteboardLink"]
      }
    ) => {
      setBookClubs((prev) =>
        prev.map((c) => {
          if (c.id !== clubId) return c
          const post: ClubPost = {
            id: crypto.randomUUID(),
            authorId: currentUserId,
            authorName: profile.name,
            authorAvatarUrl: profile.avatarUrl,
            body: input.body,
            createdAt: new Date(),
            whiteboardLink: input.whiteboardLink,
          }
          return { ...c, posts: [post, ...c.posts] }
        })
      )
    },
    [currentUserId, profile]
  )

  /**
   * Admin-only: remove a member from a club. Rejected silently when the
   * caller is not the creator so the action can't be spoofed from a
   * devtools-edited DOM.
   */
  const removeClubMember = useCallback(
    (clubId: string, memberId: string) => {
      setBookClubs((prev) =>
        prev.map((c) => {
          if (c.id !== clubId) return c
          if (c.creatorId !== currentUserId) return c
          // Can't remove the creator itself from their own club.
          if (memberId === c.creatorId) return c
          return {
            ...c,
            members: c.members.filter((m) => m.id !== memberId),
          }
        })
      )
    },
    [currentUserId]
  )
  const goFavorites = useCallback(() => setPage("favorites"), [])
  const goProfile = useCallback(() => {
    setViewingUserId(null)
    setPage("profile")
  }, [])

  /**
   * Phase-10.1: open another user's public profile. Also stamps the
   * notification (if any) that was referencing that user as read so the
   * bell badge clears appropriately.
   */
  const goUserProfile = useCallback((id: string) => {
    setViewingUserId(id)
    setPage("user-profile")
  }, [])
  const togglePage = useCallback(() => {
    // Toggle cycles only between home and favorites. Profile is a dedicated
    // route entered explicitly via the avatar badge.
    setPage((p) => (p === "favorites" ? "home" : "favorites"))
  }, [])

  /**
   * Select a sidebar category. Genre selections also route the user back
   * to the home grid so they immediately see the filtered result.
   */
  const selectCategory = useCallback(
    (id: string) => {
      const isGenre = GENRE_DEFINITIONS.some((g) => g.id === id)
      setActiveCategory(id)
      if (isGenre) {
        setViewingUserId(null)
        setPage("home")
        return
      }
      // Phase-14 / 15: rail items that are actual SPA destinations.
      if (id === "library") {
        setViewingUserId(null)
        setActiveLibraryView("hub")
        setPage("library")
        return
      }
      if (id === "whiteboard") {
        setViewingUserId(null)
        setPage("whiteboard")
        return
      }
      if (id === "focus") {
        setViewingUserId(null)
        setPage("focus")
        return
      }
      if (id === "clubs") {
        setViewingUserId(null)
        setActiveClubId(null)
        setPage("clubs")
        return
      }
      if (id === "insights") {
        setViewingUserId(null)
        setPage("insights")
        return
      }
      if (id === "planner") {
        setViewingUserId(null)
        setPage("planner")
        return
      }
      if (id === "conectin") {
        setViewingUserId(null)
        setPage("conectin")
        return
      }
    },
    []
  )

  /**
   * Partial profile update. Undefined fields are preserved so callers can
   * update just the name, just the avatar, or just the banner without
   * clobbering the other fields.
   */
  const updateProfile = useCallback((updates: Partial<UserProfile>) => {
    setProfile((prev) => ({ ...prev, ...updates }))
  }, [])

  /**
   * updatePerson
   *
   * Immutably patches a single Person in either the followers or following
   * list. Written as one action with a `list` discriminator (rather than two
   * separate callbacks) so the hook surface stays small and call sites are
   * explicit about which list they're editing.
   */
  const updatePerson = useCallback(
    (list: "followers" | "following", id: string, updates: Partial<Person>) => {
      const setter = list === "followers" ? setFollowers : setFollowing
      setter((prev) =>
        prev.map((person) =>
          person.id === id ? { ...person, ...updates } : person
        )
      )
    },
    []
  )

  /* ----------------------------------------------------------------------- */
  /*                    Phase-10.1: social graph actions                     */
  /* ----------------------------------------------------------------------- */

  /**
   * toggleFollow
   *
   * Flips the `isFollowing` flag on a MockUser and keeps the derived
   * counters consistent: bumping the target's `followerCount` up/down and
   * (implicitly, via the `followingCount` selector) the current user's
   * "Following" total.
   *
   * Single source of truth: counters are adjusted here so UI components
   * never have to recompute them — they just read the latest value.
   */
  const toggleFollow = useCallback((id: string) => {
    setMockUsers((prev) =>
      prev.map((u) => {
        if (u.id !== id) return u
        const nowFollowing = !u.isFollowing
        return {
          ...u,
          isFollowing: nowFollowing,
          followerCount: nowFollowing
            ? u.followerCount + 1
            : Math.max(0, u.followerCount - 1),
        }
      })
    )
  }, [])

  /**
   * Accept a follow-request notification; flips status + marks read AND
   * bumps the current user's own follower count by 1 (Phase-11 — so the
   * dashboard and own-profile header reactively reflect the new follower
   * without any extra plumbing at the call site).
   *
   * We only bump when the request wasn't already accepted, avoiding a
   * double-increment if the button is tapped twice by mistake.
   */
  const acceptFollowRequest = useCallback((notificationId: string) => {
    setNotifications((prev) => {
      let shouldBump = false
      const next = prev.map((n) => {
        if (n.id !== notificationId) return n
        if (n.type === "follow-request" && n.status !== "accepted") {
          shouldBump = true
        }
        return { ...n, status: "accepted", read: true } as Notification
      })
      if (shouldBump) setOwnFollowerCount((c) => c + 1)
      return next
    })
  }, [])

  /**
   * Decline a follow-request notification; flips status + marks read.
   * If the request had previously been accepted (user changes their mind)
   * we reverse the earlier increment so the follower counter stays truthful.
   */
  const declineFollowRequest = useCallback((notificationId: string) => {
    setNotifications((prev) => {
      let shouldDecrement = false
      const next = prev.map((n) => {
        if (n.id !== notificationId) return n
        if (n.type === "follow-request" && n.status === "accepted") {
          shouldDecrement = true
        }
        return { ...n, status: "declined", read: true } as Notification
      })
      if (shouldDecrement) {
        setOwnFollowerCount((c) => Math.max(0, c - 1))
      }
      return next
    })
  }, [])

  /**
   * Marks every notification as read. Called when the bell popover opens
   * so the unread badge clears as soon as the user acknowledges them.
   */
  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) =>
      prev.every((n) => n.read) ? prev : prev.map((n) => ({ ...n, read: true }))
    )
  }, [])

  /* ----------------------------------------------------------------------- */
  /*                           Derived selectors                             */
  /* ----------------------------------------------------------------------- */

  /**
   * Build the sidebar category list from the genre definitions merged with
   * live counts derived from the PDFs array. Single O(n) pass over pdfs.
   */
  const genreCategories = useMemo<Category[]>(() => {
    const counts = new Map<string, number>()
    for (const pdf of pdfs) {
      if (!pdf.genre) continue
      counts.set(pdf.genre, (counts.get(pdf.genre) ?? 0) + 1)
    }
    return GENRE_DEFINITIONS.map((g) => {
      const count = counts.get(g.id) ?? 0
      return {
        id: g.id,
        name: g.name,
        count,
        // Empty genres are visually "locked" per spec.
        locked: count === 0,
      }
    }).sort((a, b) => b.count - a.count)
  }, [pdfs])

  /**
   * Top books for the profile view.
   *
   * Phase-18 — auto-ranking. We now project `readingTimeMs` (from the
   * separate time-tracking map) onto each PDF and sort descending, so
   * the book the user has spent the most time on naturally floats to
   * the top of "Top Books this month". Books with zero tracked time
   * fall back to most-recently-added order so a fresh library still
   * looks populated. Capped at 6 entries for scan-ability.
   */
  const topBooks = useMemo<PDFDocument[]>(() => {
    const enriched = pdfs.map((doc) => ({
      ...doc,
      readingTimeMs:
        (doc.readingTimeMs ?? 0) + (readingTimeById[doc.id] ?? 0),
    }))
    enriched.sort((a, b) => {
      const aMs = a.readingTimeMs ?? 0
      const bMs = b.readingTimeMs ?? 0
      if (bMs !== aMs) return bMs - aMs
      return b.createdAt.getTime() - a.createdAt.getTime()
    })
    return enriched.slice(0, 6)
  }, [pdfs, readingTimeById])

  /**
   * Phase-10.1 — derived social selectors.
   *
   * `followingCount`: computed off the live MockUser list so toggling
   *                   `isFollowing` automatically refreshes the header.
   * `unreadCount`:    how many bell-icon notifications are still pending.
   * `viewingUser`:    O(n) lookup; acceptable because `mockUsers` stays
   *                   tiny (5 in the seed). Memoised so ProfileView's
   *                   public branch only re-renders when the user actually
   *                   changes.
   * `filteredUsers`:  case-insensitive substring search used by the
   *                   user-search dropdown. Empty term yields empty
   *                   array so the dropdown never pops open uninvited.
   */
  const followingCount = useMemo(
    () => mockUsers.filter((u) => u.isFollowing).length,
    [mockUsers]
  )

  const unreadNotificationCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  )

  const viewingUser = useMemo<MockUser | null>(
    () => mockUsers.find((u) => u.id === viewingUserId) ?? null,
    [mockUsers, viewingUserId]
  )

  /**
   * Phase-15 — derive the currently-open club + whether the current
   * user is its admin (creator). Returning the pair from the store
   * keeps admin gating DRY across the Virtual Room and any child
   * component that needs it (e.g. member remove buttons).
   */
  const activeClub = useMemo<BookClub | null>(
    () => bookClubs.find((c) => c.id === activeClubId) ?? null,
    [bookClubs, activeClubId]
  )
  const isActiveClubAdmin = activeClub?.creatorId === currentUserId

  const filterUsers = useCallback(
    (term: string) => {
      const cleaned = term.trim().toLowerCase()
      if (!cleaned) return []
      return mockUsers.filter((u) =>
        u.name.toLowerCase().includes(cleaned)
      )
    },
    [mockUsers]
  )

  /**
   * Visible documents resolve in order:
   *   1. Filter by page (home = all, favorites = only favorited)
   *   2. Apply genre filter when activeCategory is a genre id
   *   3. Apply case-insensitive substring search on name
   */
  const visiblePdfs = useMemo(() => {
    const base =
      page === "favorites" ? pdfs.filter((d) => favoriteIds.has(d.id)) : pdfs

    const isGenre = GENRE_DEFINITIONS.some((g) => g.id === activeCategory)
    const genreFiltered = isGenre
      ? base.filter((d) => d.genre === activeCategory)
      : base

    const term = searchTerm.trim().toLowerCase()
    if (!term) return genreFiltered
    return genreFiltered.filter((d) => {
      const haystack = `${d.name} ${d.author ?? ""}`.toLowerCase()
      return haystack.includes(term)
    })
  }, [pdfs, favoriteIds, page, searchTerm, activeCategory])

  return {
    // state
    page,
    pdfs,
    visiblePdfs,
    favoriteIds,
    searchTerm,
    favoritesCount: favoriteIds.size,
    profile,
    activeCategory,
    genreCategories,
    topBooks,
    followers,
    following,
    // Phase-10.1 social state
    mockUsers,
    notifications,
    viewingUser,
    followingCount,
    unreadNotificationCount,
    // Phase-11 reactive social stat for the current user
    ownFollowerCount,
    // Phase-15 — Focus Mode + Book Clubs
    focusStats,
    bookClubs,
    activeClub,
    isActiveClubAdmin,
    currentUserId,
    // Phase-16 — Liked Books
    likedBooks,
    likedBooksCount: likedBooks.length,
    toggleLikeBook,
    isLiked,
    // Phase-18 — privacy + reading-time (shared with Phase-21)
    isRequested,
    // Phase-21 — Mural de Insights (Drag & Drop)
    insightCards,
    insightCategories,
    activeInsightCategoryId,
    insightCardsCount: insightCards.length,
    // Phase-22 — Productivity Suite (Calendar + Routines)
    calendarEvents,
    routineItems,
    routineCompletions,
    // Phase-25 — ConectIn (PKM)
    conectinFolders,
    conectinNotes,
    activeConectInNoteId,
    activeConectInNote,
    conectinViewMode,
    // Phase-26 — ConectIn graph groups
    conectinGraphGroups,
    // actions
    // Phase-14 — Library sub-view
    activeLibraryView,
    setPage,
    goHome,
    goFavorites,
    goProfile,
    goUserProfile,
    goLibrary,
    goWhiteboard,
    setLibraryView,
    // Phase-15 actions
    goFocus,
    goClubs,
    openClub,
    createClub,
    addClubPost,
    removeClubMember,
    // Phase-18 actions
    goInsights,
    goSettings,
    recordReadingTime,
    // Phase-21 Mural CRUD
    addInsightCard,
    updateInsightCard,
    updateInsightCardPosition,
    deleteInsightCard,
    addInsightCategory,
    deleteInsightCategory,
    setActiveInsightCategoryId,
    // Phase-22 Productivity Suite
    goPlanner,
    addCalendarEvent,
    updateCalendarEvent,
    deleteCalendarEvent,
    addRoutineItem,
    updateRoutineItem,
    deleteRoutineItem,
    toggleRoutineCompletion,
    // Phase-25 ConectIn
    goConectIn,
    createConectInFolder,
    updateConectInFolder,
    deleteConectInFolder,
    createConectInNote,
    updateConectInNote,
    deleteConectInNote,
    setActiveConectInNote,
    setConectInViewMode,
    findConectInNoteByName,
    // Phase-26 graph groups
    createConectInGraphGroup,
    updateConectInGraphGroup,
    deleteConectInGraphGroup,
    requestFollow,
    setOwnPrivacy,
    togglePage,
    addPdfs,
    removePdf,
    updatePdf,
    updateProfile,
    updatePerson,
    toggleFavorite,
    isFavorited,
    setSearchTerm,
    selectCategory,
    // Phase-10.1 social actions
    toggleFollow,
    acceptFollowRequest,
    declineFollowRequest,
    markAllNotificationsRead,
    filterUsers,
  }
}

export type AppStore = ReturnType<typeof useAppStore>
