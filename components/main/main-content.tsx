"use client"

import { ArrowLeft, Plus, SearchX, BookmarkX } from "lucide-react"
import { PDFCard } from "@/components/pdf/pdf-card"
import { ProfileView } from "@/components/profile"
import { LibraryRoute } from "@/components/library"
import { StudyWhiteboard } from "@/components/whiteboard"
import { FocusDashboard } from "@/components/focus"
import { ClubsHub, ClubRoomView } from "@/components/clubs"
import { InsightsMural } from "@/components/insights"
import { SettingsView } from "@/components/settings"
import { PlannerView } from "@/components/planner"
import { ConectInView } from "@/components/conectin"
import { MainHeader } from "./main-header"
import { cn } from "@/lib/utils"
import type {
  AppPage,
  BookClub,
  CalendarEvent,
  CalendarEventCategoryId,
  ClubPost,
  ConectInFolder,
  ConectInIconKey,
  ConectInNote,
  DailyRoutineItem,
  FocusStats,
  InsightCardData,
  InsightCardFont,
  InsightCategory,
  LibraryView,
  MockUser,
  Notification,
  PDFDocument,
  Person,
  RoutineColorId,
  UserProfile,
} from "@/types/pdf"

interface MainContentProps {
  page: AppPage
  visiblePdfs: PDFDocument[]
  totalCount: number
  searchTerm: string
  favoritesCount: number
  isFavorited: (id: string) => boolean
  onSearchChange: (value: string) => void
  onToggleFavoritesView: () => void
  onToggleFavorite: (id: string) => void
  onOpenDocument: (doc: PDFDocument) => void
  onEditDocument: (doc: PDFDocument) => void
  onUpload: (files: FileList) => void
  onBackHome: () => void
  isDarkMode: boolean
  // Profile wiring
  profile: UserProfile
  onOpenProfile: () => void
  onEditProfile: () => void
  // Phase-7: profile expansion data
  topBooks: PDFDocument[]
  followers: Person[]
  following: Person[]
  // Phase-8: open the per-person avatar editor
  onEditPersonAvatar: (list: "followers" | "following", person: Person) => void
  // Phase-10.1: social graph
  filterUsers: (term: string) => MockUser[]
  onToggleFollow: (id: string) => void
  onSelectUser: (id: string) => void
  notifications: Notification[]
  unreadNotificationCount: number
  onNotificationsOpen: () => void
  onAcceptFollowRequest: (id: string) => void
  onDeclineFollowRequest: (id: string) => void
  /** Currently open public profile (null when not on user-profile page). */
  viewingUser: MockUser | null
  /** Current user's "Following" count — reactive; derived from mockUsers. */
  followingCount: number
  /** Current user's own follower count — reactive; bumps on accept. */
  ownFollowerCount: number
  // Phase-14 — Virtual Library + Whiteboard wiring
  /** Which Library sub-view is visible when `page === "library"`. */
  activeLibraryView: LibraryView
  /** Swap the Library sub-view without leaving the Library page. */
  onChangeLibraryView: (view: LibraryView) => void
  // Phase-16 — Likes in the Recommendations / Liked views.
  /** Ids of books the user has liked, newest-first. */
  likedBookIds: string[]
  /** Toggle the liked state for a recommendation book id. */
  onToggleLikeBook: (id: string) => void
  // Phase-15 — Focus Mode + Book Clubs
  /** Reading-habit stats rendered on the Focus Dashboard. */
  focusStats: FocusStats
  /** Full list of clubs rendered in the Clubs hub. */
  bookClubs: BookClub[]
  /** Currently-open club (null unless `page === "club-room"`). */
  activeClub: BookClub | null
  /** Whether the current user is admin of the active club. */
  isActiveClubAdmin: boolean
  /** Open a specific club's Virtual Room from the hub card. */
  onOpenClub: (id: string) => void
  /** Spawn the Create-Club modal from the hub CTA. */
  onOpenCreateClub: () => void
  /** Append a post to the active club's feed. */
  onAddClubPost: (
    clubId: string,
    input: { body: string; whiteboardLink?: ClubPost["whiteboardLink"] }
  ) => void
  /** Admin-only: remove a member from the active club. */
  onRemoveClubMember: (clubId: string, memberId: string) => void
  /** Back-arrow target from a Virtual Room → Clubs hub. */
  onBackToClubs: () => void
  /* ----------------------------------------------------------------- */
  /*        Phase-21 — Mural de Insights (Drag & Drop canvas)           */
  /* ----------------------------------------------------------------- */
  /** Full set of cards currently on the Mural. */
  insightCards: InsightCardData[]
  /** User-defined categories, in creation order. */
  insightCategories: InsightCategory[]
  /** null = "All"; otherwise a category id or the uncategorised sentinel. */
  activeInsightCategoryId: string | null
  /** Create a new card; returns the new id (or null on invalid input). */
  onAddInsightCard: (input: {
    content: string
    source: string
    categoryId: string | null
    colorId: string
    font: InsightCardFont
    x: number
    y: number
  }) => string | null
  /** Patch an existing card (content, source, category, colour, font). */
  onUpdateInsightCard: (
    id: string,
    updates: Partial<
      Pick<
        InsightCardData,
        "content" | "source" | "categoryId" | "colorId" | "font"
      >
    >
  ) => void
  /** Fired when a drag gesture finishes — persists the new `(x, y)`. */
  onUpdateInsightCardPosition: (id: string, x: number, y: number) => void
  onDeleteInsightCard: (id: string) => void
  onAddInsightCategory: (name: string) => string | null
  onDeleteInsightCategory: (id: string) => void
  onSelectInsightCategory: (id: string | null) => void
  /* ----------------------------------------------------------------- */
  /*                       Phase-18 — misc routes                       */
  /* ----------------------------------------------------------------- */
  /** Flip the current user's own-profile privacy flag. */
  onTogglePrivacy: (next: boolean) => void
  /** Patch the current user's own profile (name/email). */
  onUpdateProfile: (patch: Partial<UserProfile>) => void
  /** Jump to the Settings route from the profile gear icon. */
  onOpenSettings: () => void
  /** Whether the current user has requested follow on the open profile. */
  isRequestedOnViewing: boolean
  /** Send / cancel a follow-request (private profiles). */
  onRequestFollow: (id: string) => void
  /* ----------------------------------------------------------------- */
  /*   Phase-22 — Productivity Suite (Smart Calendar + Routines)        */
  /* ----------------------------------------------------------------- */
  /** Full list of scheduled afazeres rendered in the month grid. */
  calendarEvents: CalendarEvent[]
  /** User's habit catalogue (unchecked "today" list). */
  routineItems: DailyRoutineItem[]
  /** `dateKey → itemId[]` completion map driving the progress ring. */
  routineCompletions: Record<string, string[]>
  onAddCalendarEvent: (input: {
    title: string
    date: string
    category: CalendarEventCategoryId
    color?: string
    notes?: string
  }) => void
  onUpdateCalendarEvent: (
    id: string,
    updates: Partial<
      Pick<CalendarEvent, "title" | "date" | "category" | "color" | "notes">
    >
  ) => void
  onDeleteCalendarEvent: (id: string) => void
  onAddRoutineItem: (input: { name: string; colorId: RoutineColorId }) => void
  onUpdateRoutineItem: (
    id: string,
    updates: Partial<Pick<DailyRoutineItem, "name" | "colorId">>
  ) => void
  onDeleteRoutineItem: (id: string) => void
  onToggleRoutineComplete: (dateKey: string, itemId: string) => void
  /* ----------------------------------------------------------------- */
  /*          Phase-25 — ConectIn (Obsidian-style PKM vault)            */
  /* ----------------------------------------------------------------- */
  conectinFolders: ConectInFolder[]
  conectinNotes: ConectInNote[]
  activeConectInNoteId: string | null
  activeConectInNote: ConectInNote | null
  conectinViewMode: "editor" | "graph"
  onSetConectInViewMode: (mode: "editor" | "graph") => void
  onSelectConectInNote: (id: string | null) => void
  onCreateConectInFolder: (input?: {
    name?: string
    parentId?: string | null
    iconKey?: ConectInIconKey
    color?: string
  }) => string
  onCreateConectInNote: (input?: {
    name?: string
    folderId?: string | null
    content?: string
    iconKey?: ConectInIconKey
    color?: string
  }) => string
  onUpdateConectInFolder: (
    id: string,
    updates: Partial<
      Pick<ConectInFolder, "name" | "iconKey" | "color" | "parentId">
    >
  ) => void
  onUpdateConectInNote: (
    id: string,
    updates: Partial<
      Pick<ConectInNote, "name" | "folderId" | "content" | "iconKey" | "color">
    >
  ) => void
  onDeleteConectInFolder: (id: string) => void
  onDeleteConectInNote: (id: string) => void
  resolveConectInByName: (name: string) => ConectInNote | null
}

export function MainContent({
  page,
  visiblePdfs,
  totalCount,
  searchTerm,
  favoritesCount,
  isFavorited,
  onSearchChange,
  onToggleFavoritesView,
  onToggleFavorite,
  onOpenDocument,
  onEditDocument,
  onUpload,
  onBackHome,
  isDarkMode,
  profile,
  onOpenProfile,
  onEditProfile,
  topBooks,
  followers,
  following,
  onEditPersonAvatar,
  filterUsers,
  onToggleFollow,
  onSelectUser,
  notifications,
  unreadNotificationCount,
  onNotificationsOpen,
  onAcceptFollowRequest,
  onDeclineFollowRequest,
  viewingUser,
  followingCount,
  ownFollowerCount,
  activeLibraryView,
  onChangeLibraryView,
  likedBookIds,
  onToggleLikeBook,
  focusStats,
  bookClubs,
  activeClub,
  isActiveClubAdmin,
  onOpenClub,
  onOpenCreateClub,
  onAddClubPost,
  onRemoveClubMember,
  onBackToClubs,
  insightCards,
  insightCategories,
  activeInsightCategoryId,
  onAddInsightCard,
  onUpdateInsightCard,
  onUpdateInsightCardPosition,
  onDeleteInsightCard,
  onAddInsightCategory,
  onDeleteInsightCategory,
  onSelectInsightCategory,
  onTogglePrivacy,
  onUpdateProfile,
  onOpenSettings,
  isRequestedOnViewing,
  onRequestFollow,
  // Phase-22 — Productivity Suite
  calendarEvents,
  routineItems,
  routineCompletions,
  onAddCalendarEvent,
  onUpdateCalendarEvent,
  onDeleteCalendarEvent,
  onAddRoutineItem,
  onUpdateRoutineItem,
  onDeleteRoutineItem,
  onToggleRoutineComplete,
  // Phase-25 — ConectIn (PKM vault)
  conectinFolders,
  conectinNotes,
  activeConectInNoteId,
  activeConectInNote,
  conectinViewMode,
  onSetConectInViewMode,
  onSelectConectInNote,
  onCreateConectInFolder,
  onCreateConectInNote,
  onUpdateConectInFolder,
  onUpdateConectInNote,
  onDeleteConectInFolder,
  onDeleteConectInNote,
  resolveConectInByName,
}: MainContentProps) {
  const isFavorites = page === "favorites"
  const isProfile = page === "profile"
  const isUserProfile = page === "user-profile"
  const isLibrary = page === "library"
  const isWhiteboard = page === "whiteboard"
  const isFocus = page === "focus"
  const isClubs = page === "clubs"
  const isClubRoom = page === "club-room"
  const isInsights = page === "insights"
  const isSettings = page === "settings"
  const isPlanner = page === "planner"
  const isConectIn = page === "conectin"
  const isSearching = searchTerm.trim().length > 0

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    if (e.dataTransfer.files.length > 0) onUpload(e.dataTransfer.files)
  }
  const handleDragOver = (e: React.DragEvent) => e.preventDefault()

  return (
    <>
      {/* Phase-14/15: full-bleed routes (Whiteboard, Club Virtual Room)
          render their own chrome — hiding the global header reclaims
          the vertical space for the hero cover / canvas toolbar. */}
      {!isWhiteboard && !isClubRoom && !isConectIn && (
        <MainHeader
          page={page}
          searchTerm={searchTerm}
          onSearchChange={onSearchChange}
          onToggleFavorites={onToggleFavoritesView}
          favoritesCount={favoritesCount}
          profile={profile}
          onOpenProfile={onOpenProfile}
          filterUsers={filterUsers}
          onToggleFollow={onToggleFollow}
          onSelectUser={onSelectUser}
          notifications={notifications}
          unreadNotificationCount={unreadNotificationCount}
          onNotificationsOpen={onNotificationsOpen}
          onAcceptFollowRequest={onAcceptFollowRequest}
          onDeclineFollowRequest={onDeclineFollowRequest}
        />
      )}

      {/* SPA route branch */}
      {isInsights ? (
        <InsightsMural
          cards={insightCards}
          categories={insightCategories}
          activeCategoryId={activeInsightCategoryId}
          onAddCard={onAddInsightCard}
          onUpdateCard={onUpdateInsightCard}
          onUpdateCardPosition={onUpdateInsightCardPosition}
          onDeleteCard={onDeleteInsightCard}
          onAddCategory={onAddInsightCategory}
          onDeleteCategory={onDeleteInsightCategory}
          onSelectCategory={onSelectInsightCategory}
          /* Phase-19 — back nav returns to the Biblioteca home so
             readers never feel "stuck" inside a sub-route. */
          onBack={onBackHome}
        />
      ) : isSettings ? (
        <SettingsView
          profile={profile}
          onUpdateProfile={onUpdateProfile}
          onTogglePrivacy={onTogglePrivacy}
          /* Phase-19 — same back-nav treatment as Insights. */
          onBack={onBackHome}
        />
      ) : isConectIn ? (
        /* Phase-25 — ConectIn full-bleed PKM vault (explorer + editor + graph). */
        <ConectInView
          folders={conectinFolders}
          notes={conectinNotes}
          activeNoteId={activeConectInNoteId}
          activeNote={activeConectInNote}
          viewMode={conectinViewMode}
          onSetViewMode={onSetConectInViewMode}
          onSelectNote={onSelectConectInNote}
          onCreateFolder={onCreateConectInFolder}
          onCreateNote={onCreateConectInNote}
          onUpdateFolder={onUpdateConectInFolder}
          onUpdateNote={onUpdateConectInNote}
          onDeleteFolder={onDeleteConectInFolder}
          onDeleteNote={onDeleteConectInNote}
          resolveByName={resolveConectInByName}
          onBack={onBackHome}
        />
      ) : isPlanner ? (
        <PlannerView
          events={calendarEvents}
          routineItems={routineItems}
          routineCompletions={routineCompletions}
          focusStats={focusStats}
          onAddEvent={onAddCalendarEvent}
          onUpdateEvent={onUpdateCalendarEvent}
          onDeleteEvent={onDeleteCalendarEvent}
          onAddRoutineItem={onAddRoutineItem}
          onUpdateRoutineItem={onUpdateRoutineItem}
          onDeleteRoutineItem={onDeleteRoutineItem}
          onToggleRoutineComplete={onToggleRoutineComplete}
          onBack={onBackHome}
        />
      ) : isWhiteboard ? (
        <StudyWhiteboard onBack={onBackHome} isDarkMode={isDarkMode} />
      ) : isLibrary ? (
        <LibraryRoute
          view={activeLibraryView}
          onChangeView={onChangeLibraryView}
          likedIds={likedBookIds}
          onToggleLike={onToggleLikeBook}
        />
      ) : isFocus ? (
        <FocusDashboard stats={focusStats} onBack={onBackHome} />
      ) : isClubs ? (
        <ClubsHub
          clubs={bookClubs}
          onOpenClub={onOpenClub}
          onCreateClub={onOpenCreateClub}
          onBack={onBackHome}
        />
      ) : isClubRoom && activeClub ? (
        <ClubRoomView
          club={activeClub}
          isAdmin={isActiveClubAdmin}
          onBack={onBackToClubs}
          onAddPost={(input) => onAddClubPost(activeClub.id, input)}
          onRemoveMember={(id) => onRemoveClubMember(activeClub.id, id)}
        />
      ) : isProfile ? (
        <ProfileView
          profile={profile}
          totalPdfs={totalCount}
          favoritesCount={favoritesCount}
          onBack={onBackHome}
          onEdit={onEditProfile}
          topBooks={topBooks}
          followers={followers}
          following={following}
          onEditBook={onEditDocument}
          onEditPersonAvatar={onEditPersonAvatar}
          isOwnProfile
          /* Phase-11: surface the reactive social stats on the own
             profile header ("N Followers · M Following"). Both numbers
             flow from the store so actions taken elsewhere (Follow on a
             public profile, Accept on a follow-request) update this
             header instantly without any manual refresh. */
          followerCount={ownFollowerCount}
          followingCount={followingCount}
          /* Phase-18 — link to Settings from the profile gear icon. */
          onOpenSettings={onOpenSettings}
        />
      ) : isUserProfile && viewingUser ? (
        /* Phase-10.1 — public profile. We synthesise a `UserProfile` from
           the MockUser so ProfileView can render the header identically
           to the own-profile path without caring where the data came from. */
        <ProfileView
          profile={{
            name: viewingUser.name,
            avatarUrl: viewingUser.avatarUrl,
          }}
          totalPdfs={0}
          favoritesCount={0}
          onBack={onBackHome}
          topBooks={viewingUser.topBooks ?? topBooks}
          followers={viewingUser.followers ?? []}
          following={viewingUser.following ?? []}
          isOwnProfile={false}
          followerCount={viewingUser.followerCount}
          followingCount={viewingUser.followingCount}
          isFollowing={viewingUser.isFollowing}
          onToggleFollow={() => onToggleFollow(viewingUser.id)}
          coverColor={viewingUser.coverColor}
          /* Phase-18 — private-profile wiring: lock content for
             non-followers and expose the Requested three-state button. */
          isPrivate={viewingUser.isPrivate}
          isRequested={isRequestedOnViewing}
          onRequestFollow={() => onRequestFollow(viewingUser.id)}
        />
      ) : (
        <div className="px-8 pt-8 pb-16">
          {/* Title row */}
          <div className="flex items-start justify-between gap-4 mb-8">
            <div className="flex items-baseline gap-2">
              {isFavorites && (
                <button
                  type="button"
                  onClick={onBackHome}
                  className={cn(
                    "mr-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full",
                    "text-xs font-medium text-muted-foreground",
                    "bg-muted hover:bg-sidebar-hover hover:text-foreground",
                    "transition-colors"
                  )}
                  aria-label="Back to home"
                >
                  <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  Back
                </button>
              )}
              <h1 className="text-4xl md:text-5xl font-light tracking-tight text-foreground">
                {isFavorites ? "Your Favorites" : "Free Resources"}
              </h1>
              <sup className="text-base text-muted-foreground">
                {isFavorites ? favoritesCount : totalCount}
              </sup>
            </div>

            {/* Following badge — clickable reminder of the social state
                living in the store. Subtle, but useful feedback loop: the
                number updates instantly when the user follows/unfollows
                from the search dropdown. */}
            {!isFavorites && followingCount > 0 && (
              <span
                className={cn(
                  "text-xs font-medium text-muted-foreground",
                  "px-3 py-1.5 rounded-full bg-muted"
                )}
              >
                Following{" "}
                <span className="text-foreground font-semibold tabular-nums">
                  {followingCount}
                </span>
              </span>
            )}
          </div>

          {/* Grid */}
          <section
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            className={cn(
              "grid gap-5",
              "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5"
            )}
          >
            {/* Upload tile only on Home */}
            {!isFavorites && !isSearching && (
              <label
                className={cn(
                  "group relative flex flex-col rounded-2xl overflow-hidden",
                  "border-2 border-dashed border-border bg-card/40",
                  "hover:border-accent/60 hover:bg-card transition-colors cursor-pointer",
                  "min-h-[220px]"
                )}
              >
                <input
                  type="file"
                  accept="application/pdf"
                  multiple
                  className="sr-only"
                  onChange={(e) =>
                    e.target.files && onUpload(e.target.files)
                  }
                />
                <div className="flex-1 flex flex-col items-center justify-center gap-3 text-muted-foreground">
                  <span className="p-3 rounded-full bg-muted group-hover:bg-accent/10 group-hover:text-accent transition-colors">
                    <Plus className="w-6 h-6" />
                  </span>
                  <span className="text-sm font-medium">Add PDF</span>
                  <span className="text-xs opacity-70 px-6 text-center">
                    Drop PDF files here or click to upload
                  </span>
                </div>
              </label>
            )}

            {visiblePdfs.map((doc) => (
              <PDFCard
                key={doc.id}
                document={doc}
                onOpen={() => onOpenDocument(doc)}
                onEdit={() => onEditDocument(doc)}
                onToggleFavorite={() => onToggleFavorite(doc.id)}
                isFavorited={isFavorited(doc.id)}
                isDarkMode={isDarkMode}
              />
            ))}
          </section>

          {/* Empty states */}
          {visiblePdfs.length === 0 && (
            <EmptyState
              mode={
                isSearching ? "search" : isFavorites ? "favorites" : "home"
              }
              onBackHome={onBackHome}
            />
          )}
        </div>
      )}
    </>
  )
}

function EmptyState({
  mode,
  onBackHome,
}: {
  mode: "search" | "favorites" | "home"
  onBackHome: () => void
}) {
  if (mode === "search") {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-muted-foreground text-center">
        <SearchX className="w-10 h-10 mb-4 opacity-60" />
        <p className="text-lg font-medium mb-1 text-foreground">
          No matches
        </p>
        <p className="text-sm opacity-80">
          Try a different term or clear the search to see everything.
        </p>
      </div>
    )
  }

  if (mode === "favorites") {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-muted-foreground text-center">
        <BookmarkX className="w-10 h-10 mb-4 opacity-60" />
        <p className="text-lg font-medium mb-1 text-foreground">
          No favorites yet
        </p>
        <p className="text-sm opacity-80 mb-5">
          Tap the bookmark icon on any card to save it here.
        </p>
        <button
          type="button"
          onClick={onBackHome}
          className={cn(
            "inline-flex items-center gap-2 px-4 py-2 rounded-full",
            "bg-foreground text-background text-sm font-medium",
            "hover:opacity-90 transition-opacity"
          )}
        >
          <ArrowLeft className="w-4 h-4" />
          Browse resources
        </button>
      </div>
    )
  }

  return null
}
