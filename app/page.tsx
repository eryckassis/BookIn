"use client"

import { useEffect, useMemo, useState } from "react"
import { Sidebar } from "@/components/sidebar/sidebar"
import { MainContent } from "@/components/main/main-content"
import { PDFViewer, EditCardModal } from "@/components/pdf"
import { EditPersonAvatarModal, EditProfileModal } from "@/components/profile"
import { BuyMeACoffeeModal } from "@/components/coffee"
import { Preloader } from "@/components/preloader"
import { CreateClubModal } from "@/components/clubs"
import { PomodoroWidget } from "@/components/focus"
import { AudioPlayer } from "@/components/audio-player"
import { useAppStore } from "@/hooks/use-app-store"
import { useLenis } from "@/hooks/use-lenis"
import { PomodoroProvider } from "@/hooks/use-pomodoro-context"
import { AudioPlayerProvider } from "@/hooks/use-audio-player-context"
import {
  CURRENT_USER_ID,
  SAMPLE_BOOK_CLUBS,
  SAMPLE_FOCUS_STATS,
} from "@/lib/mock-phase15"
import { cn } from "@/lib/utils"
import type {
  Category,
  MockUser,
  Notification,
  PDFDocument,
  Person,
} from "@/types/pdf"

/**
 * Rail categories (Icons / Learn / Easings) live alongside the genre list but
 * are rendered in a separate "bottom rail" in the sidebar. We keep them
 * authored here so the sidebar stays purely presentational and the store
 * only has to worry about literary genres.
 */
/*
 * Phase-14 → 15 rail destinations. "Easings" was retired in Phase 15 and
 * replaced by two real pages: Focus Mode (habits / Pomodoro dashboard)
 * and Book Clubs (virtual rooms). All four slots are now navigable.
 */
const RAIL_CATEGORIES: Category[] = [
  { id: "library", name: "Biblioteca Virtual", count: 0, locked: false },
  { id: "whiteboard", name: "Whiteboard", count: 0, locked: false },
  { id: "focus", name: "Modo Foco", count: 0, locked: false },
  { id: "clubs", name: "Clubes de Leitura", count: 0, locked: false },
  /* Phase-18 — Cofre de Insights (spaced-repetition flashcards). */
  { id: "insights", name: "Cofre de Insights", count: 0, locked: false },
  /* Phase-22 — Produtividade (Smart Calendar + Rotinas). */
  { id: "planner", name: "Agenda e Rotinas", count: 0, locked: false },
  /* Phase-25 — ConectIn: Obsidian-style PKM vault (markdown + graph). */
  { id: "conectin", name: "ConectIn", count: 0, locked: false },
]

/**
 * Sample book library used to seed the demo. Each entry has a genre+author
 * so the sidebar genre counts are populated out of the box and the "Top
 * Books this month" profile section has something to render.
 *
 * Covers are royalty-free Unsplash book shots cropped 4:3.
 */
const SAMPLE_RESOURCES: PDFDocument[] = [
  {
    id: "s-1",
    name: "The Midnight Library",
    author: "Matt Haig",
    genre: "fiction",
    thumbnail:
      "https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=600&h=450&fit=crop",
    file: null,
    url: "",
    createdAt: new Date(),
  },
  {
    id: "s-2",
    name: "Atomic Habits",
    author: "James Clear",
    genre: "self-help",
    thumbnail:
      "https://images.unsplash.com/photo-1589829085413-56de8ae18c73?w=600&h=450&fit=crop",
    file: null,
    url: "",
    createdAt: new Date(),
  },
  {
    id: "s-3",
    name: "Dune",
    author: "Frank Herbert",
    genre: "science-fiction",
    thumbnail:
      "https://images.unsplash.com/photo-1518281420975-50db6e5d0a97?w=600&h=450&fit=crop",
    file: null,
    url: "",
    createdAt: new Date(),
  },
  {
    id: "s-4",
    name: "Pride and Prejudice",
    author: "Jane Austen",
    genre: "romance",
    thumbnail:
      "https://images.unsplash.com/photo-1512820790803-83ca734da794?w=600&h=450&fit=crop",
    file: null,
    url: "",
    createdAt: new Date(),
  },
  {
    id: "s-5",
    name: "Clean Code",
    author: "Robert C. Martin",
    genre: "technical",
    thumbnail:
      "https://images.unsplash.com/photo-1555949963-aa79dcee981c?w=600&h=450&fit=crop",
    file: null,
    url: "",
    createdAt: new Date(),
  },
  {
    id: "s-6",
    name: "Sapiens",
    author: "Yuval Noah Harari",
    genre: "non-fiction",
    thumbnail:
      "https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?w=600&h=450&fit=crop",
    file: null,
    url: "",
    createdAt: new Date(),
  },
  {
    id: "s-7",
    name: "The Name of the Wind",
    author: "Patrick Rothfuss",
    genre: "fantasy",
    thumbnail:
      "https://images.unsplash.com/photo-1535905557558-afc4877a26fc?w=600&h=450&fit=crop",
    file: null,
    url: "",
    createdAt: new Date(),
  },
  {
    id: "s-8",
    name: "Gone Girl",
    author: "Gillian Flynn",
    genre: "mystery",
    thumbnail:
      "https://images.unsplash.com/photo-1543002588-bfa74002ed7e?w=600&h=450&fit=crop",
    file: null,
    url: "",
    createdAt: new Date(),
  },
  {
    id: "s-9",
    name: "Steve Jobs",
    author: "Walter Isaacson",
    genre: "biography",
    thumbnail:
      "https://images.unsplash.com/photo-1495446815901-a7297e633e8d?w=600&h=450&fit=crop",
    file: null,
    url: "",
    createdAt: new Date(),
  },
  {
    id: "s-10",
    name: "The Pragmatic Programmer",
    author: "Andrew Hunt",
    genre: "technical",
    thumbnail:
      "https://images.unsplash.com/photo-1532012197267-da84d127e765?w=600&h=450&fit=crop",
    file: null,
    url: "",
    createdAt: new Date(),
  },
]

/**
 * Mock followers. Kept below 10 so the "Show all" button is hidden on
 * this side, per the spec's >=10 rule.
 */
const SAMPLE_FOLLOWERS: Person[] = [
  { id: "f-1", name: "AndyNeon", role: "Profile" },
  { id: "f-2", name: "Duda Pereira", role: "Profile" },
  { id: "f-3", name: "everseen", role: "Profile" },
  { id: "f-4", name: "Jessie Meloni", role: "Profile" },
  { id: "f-5", name: "marrie", role: "Profile" },
  { id: "f-6", name: "Meinstacks", role: "Profile" },
  { id: "f-7", name: "nolan", role: "Profile" },
  { id: "f-8", name: "Savage", role: "Profile" },
  { id: "f-9", name: "Vitória Helena", role: "Profile" },
]

/**
 * Mock following list. 12 items — triggers the "Show all" button.
 */
const SAMPLE_FOLLOWING: Person[] = [
  { id: "g-1", name: "Alok", role: "Artist" },
  { id: "g-2", name: "Angus & Julia Stone", role: "Artist" },
  { id: "g-3", name: "Austin Farwell", role: "Artist" },
  { id: "g-4", name: "Bon Iver", role: "Artist" },
  { id: "g-5", name: "Chris Stapleton", role: "Artist" },
  { id: "g-6", name: "Coldplay", role: "Artist" },
  { id: "g-7", name: "Driftwood Drive", role: "Artist" },
  { id: "g-8", name: "Dubdogz", role: "Artist" },
  { id: "g-9", name: "Gabrielle Aplin", role: "Artist" },
  { id: "g-10", name: "Gibran Alcocer", role: "Artist" },
  { id: "g-11", name: "Hans Zimmer", role: "Artist" },
  { id: "g-12", name: "Kygo", role: "Artist" },
]

/**
 * Phase-10.1 mock user pool.
 *
 * Five discoverable users shown in the search dropdown and rendered as
 * "public profiles" when the visitor clicks through. Each entry is
 * self-contained (avatar URL, cover color, follower/following counts, and
 * optional nested followers/following lists) so the public-profile view
 * can render fully from a single object — no extra fetches required.
 *
 * `isFollowing` starts pre-seeded on two users so the home screen already
 * shows a non-zero "Following N" counter, and `followerCount` doubles as
 * the number rendered under the public profile's name per the spec's
 * Maria Clara reference ("29 Followers").
 */
const SAMPLE_MOCK_USERS: MockUser[] = [
  {
    id: "u-1",
    name: "Maria Clara",
    avatarUrl:
      "/placeholder.svg?height=200&width=200",
    bio: "Reader & curator",
    isFollowing: true,
    followerCount: 29,
    followingCount: 152,
    coverColor: "#3f3f46",
    followers: [
      { id: "u-1-f-1", name: "Alex Diogo", role: "Profile" },
      { id: "u-1-f-2", name: "Castro", role: "Profile" },
      { id: "u-1-f-3", name: "Davi Santos", role: "Profile" },
      { id: "u-1-f-4", name: "Eryckeishow", role: "Profile" },
      { id: "u-1-f-5", name: "Fabricio F", role: "Profile" },
      { id: "u-1-f-6", name: "Fábio Lucas", role: "Profile" },
      { id: "u-1-f-7", name: "Gabriela Barbosa", role: "Profile" },
      { id: "u-1-f-8", name: "gabrielbaresi", role: "Profile" },
      { id: "u-1-f-9", name: "Guilherme Venâncio", role: "Profile" },
      { id: "u-1-f-10", name: "guilhermeandrade", role: "Profile" },
    ],
    following: [
      { id: "u-1-g-1", name: "Kygo", role: "Artist" },
      { id: "u-1-g-2", name: "Bon Iver", role: "Artist" },
      { id: "u-1-g-3", name: "Hans Zimmer", role: "Artist" },
      { id: "u-1-g-4", name: "Coldplay", role: "Artist" },
    ],
  },
  {
    id: "u-2",
    name: "Beatriz",
    avatarUrl:
      "/placeholder.svg?height=200&width=200",
    bio: "7 public playlists",
    isFollowing: true,
    followerCount: 31,
    followingCount: 20,
    coverColor: "#4a6b4a",
    followers: [
      { id: "u-2-f-1", name: "Duda Pereira", role: "Profile" },
      { id: "u-2-f-2", name: "Marrie", role: "Profile" },
      { id: "u-2-f-3", name: "AndyNeon", role: "Profile" },
      { id: "u-2-f-4", name: "Jessie Meloni", role: "Profile" },
      { id: "u-2-f-5", name: "Vitória Helena", role: "Profile" },
    ],
    following: [
      { id: "u-2-g-1", name: "Dubdogz", role: "Artist" },
      { id: "u-2-g-2", name: "Alok", role: "Artist" },
    ],
  },
  {
    id: "u-3",
    name: "Maria Luiza Lima",
    avatarUrl:
      "/placeholder.svg?height=200&width=200",
    bio: "Bookworm",
    isFollowing: false,
    followerCount: 14,
    followingCount: 87,
    coverColor: "#6b4e3b",
    followers: [],
    following: [],
  },
  {
    id: "u-4",
    name: "Mariangela Consoli",
    avatarUrl:
      "/placeholder.svg?height=200&width=200",
    bio: "Sharing my shelf",
    isFollowing: false,
    followerCount: 112,
    followingCount: 201,
    coverColor: "#5c3b6b",
    followers: [],
    following: [],
  },
  {
    id: "u-5",
    name: "Maria Emboava",
    avatarUrl:
      "/placeholder.svg?height=200&width=200",
    bio: "Poetry & prose",
    isFollowing: false,
    followerCount: 47,
    followingCount: 63,
    coverColor: "#3b5c6b",
    followers: [],
    following: [],
  },
]

/**
 * Phase-10.1 mock notification feed.
 *
 * Seeded with two pending follow-requests and one informational entry so
 * the bell icon visually shows an unread badge on first paint. Timestamps
 * are computed off `Date.now()` at module load — close enough for a demo.
 */
const NOW = Date.now()
const SAMPLE_NOTIFICATIONS: Notification[] = [
  {
    id: "n-1",
    type: "follow-request",
    userId: "u-3",
    userName: "Maria Luiza Lima",
    userAvatar: "/placeholder.svg?height=100&width=100",
    createdAt: new Date(NOW - 5 * 60_000),
    read: false,
    status: "pending",
  },
  {
    id: "n-2",
    type: "follow-request",
    userId: "u-4",
    userName: "Mariangela Consoli",
    userAvatar: "/placeholder.svg?height=100&width=100",
    createdAt: new Date(NOW - 3 * 3600_000),
    read: false,
    status: "pending",
  },
  {
    id: "n-3",
    type: "new-follower",
    userId: "u-5",
    userName: "Maria Emboava",
    userAvatar: "/placeholder.svg?height=100&width=100",
    createdAt: new Date(NOW - 2 * 86_400_000),
    read: false,
    status: "pending",
  },
]

export default function Home() {
  const [isDarkMode, setIsDarkMode] = useState(true)
  const [isCollapsed, setIsCollapsed] = useState(true)
  const [selectedDocument, setSelectedDocument] = useState<PDFDocument | null>(
    null
  )
  const [editingDocument, setEditingDocument] = useState<PDFDocument | null>(
    null
  )
  const [isEditingProfile, setIsEditingProfile] = useState(false)
  // Phase-8: which person (if any) is being re-avatarified, and which list
  // they live in so the save callback knows where to patch the state.
  const [editingPerson, setEditingPerson] = useState<{
    list: "followers" | "following"
    person: Person
  } | null>(null)
  // Phase-11: controls the "Buy me a coffee" modal spawned from the sidebar.
  const [isCoffeeOpen, setIsCoffeeOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  const initialPdfs = useMemo(() => SAMPLE_RESOURCES, [])
  const store = useAppStore({
    initialPdfs,
    initialFollowers: SAMPLE_FOLLOWERS,
    initialFollowing: SAMPLE_FOLLOWING,
    initialMockUsers: SAMPLE_MOCK_USERS,
    initialNotifications: SAMPLE_NOTIFICATIONS,
    // Phase-11: seed so the own profile / dashboard has a believable
    // non-zero follower count on first paint. Matches the size of the
    // SAMPLE_FOLLOWERS list (9) so the two stay visually consistent.
    initialOwnFollowerCount: SAMPLE_FOLLOWERS.length,
    // Phase-15 seeds — reading habits + two starter book clubs.
    initialFocusStats: SAMPLE_FOCUS_STATS,
    initialBookClubs: SAMPLE_BOOK_CLUBS,
    currentUserId: CURRENT_USER_ID,
  })

  // Phase-15 — controls the "Create a club" modal spawned from the hub.
  const [isCreateClubOpen, setIsCreateClubOpen] = useState(false)

  /*
   * Phase-9 fix: Lenis is now attached to `window` (default wrapper).
   * Previously it targeted a custom `<main>` scroll container which caused
   * two issues:
   *  1. IntersectionObservers in child sections (Followers / Following /
   *     Top Books) observe against the viewport by default. When the scroll
   *     happens inside a custom wrapper + Lenis, IO wasn't firing reliably
   *     so those sections were stuck at opacity-0 until a re-layout.
   *  2. Any sibling layout that cut the main wrapper's height (e.g. sticky
   *     siblings, `overflow-hidden`) would freeze the scroll entirely.
   * With window-level Lenis, scrolling is native to the document again and
   * all IntersectionObservers resolve against the same real viewport.
   */
  useLenis()

  // Toggle root theme class — the app is dark-first.
  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDarkMode)
  }, [isDarkMode])

  // Categories shown in the sidebar: live genre list from the store merged
  // with the static bottom rail. Memoised so the sidebar only re-renders
  // when the PDF list changes.
  const sidebarCategories = useMemo<Category[]>(
    () => [...store.genreCategories, ...RAIL_CATEGORIES],
    [store.genreCategories]
  )

  return (
    /*
     * Phase-18 wrap: the app is now tree-wrapped by two context providers
     * hoisted to the top. Both have one job: **persist state across
     * navigation**.
     *
     *   - PomodoroProvider: single `usePomodoro` instance survives route
     *     changes so the floating timer no longer resets every time the
     *     user leaves the PDF viewer.
     *   - AudioPlayerProvider: single `<audio>` element + track / time
     *     state shared across the app so the bottom bar keeps playing
     *     regardless of which page is mounted.
     *
     * Phase-9 layout fix (preserved):
     *   - `min-h-screen` (not `h-screen`) lets the content push the page
     *     height naturally, re-enabling document-level scrolling.
     *   - Removed `overflow-hidden` so long profile views can actually
     *     scroll.
     *   - `w-full` guarantees the shell fills the viewport width even
     *     when the Sidebar is collapsed.
     */
    <PomodoroProvider>
      <AudioPlayerProvider>
    <div
      className={cn(
        "relative flex w-full min-h-screen",
        isDarkMode && "dark"
      )}
    >
      <Sidebar
        isCollapsed={isCollapsed}
        onToggleCollapse={() => setIsCollapsed((v) => !v)}
        isDarkMode={isDarkMode}
        onToggleDarkMode={() => setIsDarkMode((v) => !v)}
        categories={sidebarCategories}
        activeCategory={store.activeCategory}
        onCategorySelect={store.selectCategory}
          freeCount={store.pdfs.length}
          onOpenCoffee={() => setIsCoffeeOpen(true)}
          /* Phase-19 — clicking the sidebar logo routes back to the
             Biblioteca home so the user always has a "safe port" to
             return to from any nested sub-view. */
          onLogoClick={store.goHome}
        />

      {/*
        Main content area.
        - `flex-1 min-w-0 w-full` — the flex child must allow itself to be
          narrower than its intrinsic content (min-w-0) while still filling
          the remaining row space. Without `min-w-0` a large grid child
          could push main wider than the flex cell, clipping sections when
          the Sidebar toggles width.
        - No `overflow-*` here — scrolling is handled at the document level
          by Lenis, so children like Followers/Following lift the page
          height naturally instead of being trapped in a hidden scroll box.
      */}
      <main
        className="flex-1 min-w-0 w-full bg-background text-foreground theme-transition"
      >
        <MainContent
          page={store.page}
          visiblePdfs={store.visiblePdfs}
          totalCount={store.pdfs.length}
          searchTerm={store.searchTerm}
          favoritesCount={store.favoritesCount}
          isFavorited={store.isFavorited}
          onSearchChange={store.setSearchTerm}
          onToggleFavoritesView={store.togglePage}
          onToggleFavorite={store.toggleFavorite}
          onOpenDocument={setSelectedDocument}
          onEditDocument={setEditingDocument}
          onUpload={store.addPdfs}
          onBackHome={store.goHome}
          isDarkMode={isDarkMode}
          profile={store.profile}
          onOpenProfile={store.goProfile}
          onEditProfile={() => setIsEditingProfile(true)}
          topBooks={store.topBooks}
          followers={store.followers}
          following={store.following}
          onEditPersonAvatar={(list, person) =>
            setEditingPerson({ list, person })
          }
          // Phase-10.1: social graph wiring
          filterUsers={store.filterUsers}
          onToggleFollow={store.toggleFollow}
          onSelectUser={store.goUserProfile}
          notifications={store.notifications}
          unreadNotificationCount={store.unreadNotificationCount}
          onNotificationsOpen={store.markAllNotificationsRead}
          onAcceptFollowRequest={store.acceptFollowRequest}
          onDeclineFollowRequest={store.declineFollowRequest}
          viewingUser={store.viewingUser}
          followingCount={store.followingCount}
          ownFollowerCount={store.ownFollowerCount}
          /* Phase-14 — Library sub-view routing */
          activeLibraryView={store.activeLibraryView}
          onChangeLibraryView={store.setLibraryView}
          /* Phase-16 — Likes in the Recommendations / Liked views */
          likedBookIds={store.likedBooks}
          onToggleLikeBook={store.toggleLikeBook}
          /* Phase-21 — Mural de Insights (Drag & Drop) */
          insightCards={store.insightCards}
          insightCategories={store.insightCategories}
          activeInsightCategoryId={store.activeInsightCategoryId}
          onAddInsightCard={store.addInsightCard}
          onUpdateInsightCard={store.updateInsightCard}
          onUpdateInsightCardPosition={store.updateInsightCardPosition}
          onDeleteInsightCard={store.deleteInsightCard}
          onAddInsightCategory={store.addInsightCategory}
          onDeleteInsightCategory={store.deleteInsightCategory}
          onSelectInsightCategory={store.setActiveInsightCategoryId}
          /* Phase-18 — Settings + Privacy */
          onTogglePrivacy={store.setOwnPrivacy}
          onUpdateProfile={store.updateProfile}
          onOpenSettings={store.goSettings}
          isRequestedOnViewing={
            store.viewingUser
              ? store.isRequested(store.viewingUser.id)
              : false
          }
          onRequestFollow={store.requestFollow}
          /* Phase-15 — Focus Mode + Book Clubs */
          focusStats={store.focusStats}
          bookClubs={store.bookClubs}
          activeClub={store.activeClub}
          isActiveClubAdmin={store.isActiveClubAdmin}
          onOpenClub={store.openClub}
          onOpenCreateClub={() => setIsCreateClubOpen(true)}
          onAddClubPost={store.addClubPost}
          onRemoveClubMember={store.removeClubMember}
          onBackToClubs={store.goClubs}
          /* Phase-22 — Productivity Suite (Smart Calendar + Routines) */
          calendarEvents={store.calendarEvents}
          routineItems={store.routineItems}
          routineCompletions={store.routineCompletions}
          onAddCalendarEvent={store.addCalendarEvent}
          onUpdateCalendarEvent={store.updateCalendarEvent}
          onDeleteCalendarEvent={store.deleteCalendarEvent}
          onAddRoutineItem={store.addRoutineItem}
          onUpdateRoutineItem={store.updateRoutineItem}
          onDeleteRoutineItem={store.deleteRoutineItem}
          onToggleRoutineComplete={store.toggleRoutineCompletion}
          /* Phase-25 — ConectIn (Obsidian-style PKM vault) */
          conectinFolders={store.conectinFolders}
          conectinNotes={store.conectinNotes}
          activeConectInNoteId={store.activeConectInNoteId}
          activeConectInNote={store.activeConectInNote}
          conectinViewMode={store.conectinViewMode}
          onSetConectInViewMode={store.setConectInViewMode}
          onSelectConectInNote={store.setActiveConectInNote}
          onCreateConectInFolder={store.createConectInFolder}
          onCreateConectInNote={store.createConectInNote}
          onUpdateConectInFolder={store.updateConectInFolder}
          onUpdateConectInNote={store.updateConectInNote}
          onDeleteConectInFolder={store.deleteConectInFolder}
          onDeleteConectInNote={store.deleteConectInNote}
          resolveConectInByName={store.findConectInNoteByName}
        />
      </main>

      {selectedDocument && (
        <PDFViewer
          document={selectedDocument}
          onClose={() => setSelectedDocument(null)}
          isDarkMode={isDarkMode}
          /* Phase-21 — the auto-capture from highlighter → Cofre has
             been removed. The Mural is now a fully manual canvas
             where users author their own cards. The highlighter in
             the viewer still paints coloured marks on the page but no
             longer produces insights. */
          /* Phase-18 — 5 s heartbeat while reading. Drives the
             auto-ranked "Top Books this month" on the profile. */
          onReadingTick={(ms) =>
            store.recordReadingTime(selectedDocument.id, ms)
          }
        />
      )}

      <EditCardModal
        document={editingDocument}
        open={!!editingDocument}
        onOpenChange={(open) => {
          if (!open) setEditingDocument(null)
        }}
        onSave={store.updatePdf}
        onDelete={store.removePdf}
      />

      <EditProfileModal
        profile={store.profile}
        open={isEditingProfile}
        onOpenChange={setIsEditingProfile}
        onSave={store.updateProfile}
      />

      {/* Per-person avatar editor — reuses the shared crop pipeline. The
          store updates the relevant list (followers/following) immutably
          so the grid re-renders only the touched tile. */}
      <EditPersonAvatarModal
        person={editingPerson?.person ?? null}
        open={!!editingPerson}
        onOpenChange={(open) => {
          if (!open) setEditingPerson(null)
        }}
        onSave={(id, avatarUrl) => {
          if (!editingPerson) return
          store.updatePerson(editingPerson.list, id, { avatarUrl })
        }}
      />

      {/* Phase-11 — Buy Me A Coffee. The Pix key is a placeholder value
          per spec ("deixe um placeholder generoso"); personalisation
          image flows through `updateProfile({ coffeeImageUrl })` so it
          persists alongside the rest of the user record for the session. */}
      <BuyMeACoffeeModal
        open={isCoffeeOpen}
        onOpenChange={setIsCoffeeOpen}
        currentImageUrl={store.profile.coffeeImageUrl}
        onSaveImage={(dataUrl) =>
          store.updateProfile({ coffeeImageUrl: dataUrl })
        }
        onRemoveImage={() =>
          store.updateProfile({ coffeeImageUrl: undefined })
        }
        pixKey="the-vault@pixkey.com"
      />

      {/* Phase-15 — Create a Book Club. Spawns from the Clubs hub. On
          create we hand the new id back via `onCreated` so we can route
          directly into the freshly-minted Virtual Room without making
          the user click the card. */}
      <CreateClubModal
        open={isCreateClubOpen}
        onOpenChange={setIsCreateClubOpen}
        pdfs={store.pdfs}
        onCreate={store.createClub}
        onCreated={(id) => store.openClub(id)}
      />

      {isLoading && (
        <Preloader
          logoText="OSMO"
          onComplete={() => setIsLoading(false)}
        />
      )}

      {/*
        Phase-18 — global floating Pomodoro widget. Hoisted here (above
        the main layout but inside the providers) so it's visible on
        every page AND so its state survives navigation. Starts
        collapsed; user can expand + drag it anywhere on the viewport.
      */}
      <PomodoroWidget defaultCollapsed />

      {/*
        Phase-18 — global Spotify-style audio player bar. The component
        renders nothing until a track is set (see `playDocument` in the
        PDF toolbar), then slides up from the bottom of the viewport
        with the full player chrome (capa + tempo + volume + controles).
      */}
      <AudioPlayer />
    </div>
      </AudioPlayerProvider>
    </PomodoroProvider>
  )
}
