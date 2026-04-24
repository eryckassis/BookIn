/**
 * Phase-15 seed data — Focus Dashboard + Book Clubs.
 *
 * Kept in `lib/` (not `app/page.tsx`) so the app shell stays lean and
 * the seeds can be imported from Storybook / tests without pulling the
 * entire page graph. All timestamps are computed at module-load so the
 * "today" markers stay accurate without timezone gymnastics.
 */

import type {
  BookClub,
  ClubPost,
  FocusStats,
  ReadingDay,
} from "@/types/pdf"

/* -------------------------------------------------------------------------- */
/*                             Focus Mode seeds                               */
/* -------------------------------------------------------------------------- */

/**
 * Seven-day reading-minutes series. Ordered oldest → newest so the chart
 * renders Mon→Sun left-to-right when the week starts on Monday; the last
 * entry is tagged `isToday` so the dashboard can accent it.
 */
const WEEK_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const

export const SAMPLE_WEEKLY_MINUTES: ReadingDay[] = [
  { label: WEEK_LABELS[0], minutes: 42 },
  { label: WEEK_LABELS[1], minutes: 68 },
  { label: WEEK_LABELS[2], minutes: 25 },
  { label: WEEK_LABELS[3], minutes: 95 },
  { label: WEEK_LABELS[4], minutes: 58 },
  { label: WEEK_LABELS[5], minutes: 110 },
  { label: WEEK_LABELS[6], minutes: 74, isToday: true },
]

export const SAMPLE_FOCUS_STATS: FocusStats = {
  streakDays: 12,
  pagesPerHour: 15,
  minutesToday: 74,
  weeklyMinutes: SAMPLE_WEEKLY_MINUTES,
}

/* -------------------------------------------------------------------------- */
/*                              Book Club seeds                               */
/* -------------------------------------------------------------------------- */

const NOW = Date.now()
const hoursAgo = (h: number) => new Date(NOW - h * 3_600_000)
const daysAgo = (d: number) => new Date(NOW - d * 86_400_000)

/**
 * Reference ids.
 * `CURRENT_USER_ID` must match `useAppStore.currentUserId` (defaults to
 * "me") so the admin gating (`creatorId === currentUserId`) works for
 * the demo. The other ids are just mock members.
 */
export const CURRENT_USER_ID = "me"

const SAMPLE_POSTS_CLUB_1: ClubPost[] = [
  {
    id: "p-1-1",
    authorId: "u-1",
    authorName: "Maria Clara",
    authorAvatarUrl: "/placeholder.svg?height=100&width=100",
    body: "Just finished chapter 5 — the twist with Nora's regrets hit harder than I expected. Anyone else feeling emotionally wrecked?",
    createdAt: hoursAgo(2),
    whiteboardLink: {
      title: "Chapter 5 — Regret Loop",
      snippet:
        "Diagram of the infinite regret branches; key quote highlighted on p.142.",
      updatedAt: "Apr 18",
    },
  },
  {
    id: "p-1-2",
    authorId: "u-2",
    authorName: "Beatriz",
    authorAvatarUrl: "/placeholder.svg?height=100&width=100",
    body: "I made a little map of her lives to keep track, sharing it here so nobody gets lost like I did around chapter 3.",
    createdAt: hoursAgo(9),
    whiteboardLink: {
      title: "Nora's Parallel Lives — Map",
      snippet: "Tree of choices + outcomes. Colour-coded by mood.",
      updatedAt: "Apr 17",
    },
  },
  {
    id: "p-1-3",
    authorId: "u-5",
    authorName: "Maria Emboava",
    authorAvatarUrl: "/placeholder.svg?height=100&width=100",
    body: "Slow reader checking in — currently on chapter 2 but loving the pacing. No spoilers please!",
    createdAt: daysAgo(1),
  },
]

const SAMPLE_POSTS_CLUB_2: ClubPost[] = [
  {
    id: "p-2-1",
    authorId: "u-3",
    authorName: "Maria Luiza Lima",
    authorAvatarUrl: "/placeholder.svg?height=100&width=100",
    body: "The 1% rule from chapter 3 changed how I think about my daily reading goal. Anyone already applying it this week?",
    createdAt: hoursAgo(5),
  },
  {
    id: "p-2-2",
    authorId: "u-4",
    authorName: "Mariangela Consoli",
    authorAvatarUrl: "/placeholder.svg?height=100&width=100",
    body: "Sketched my habit stack on the whiteboard. Morning coffee → read 10 pages → journal. Game-changer.",
    createdAt: daysAgo(2),
    whiteboardLink: {
      title: "My Habit Stack",
      snippet: "Morning routine wired to coffee as the anchor cue.",
      updatedAt: "Apr 15",
    },
  },
]

export const SAMPLE_BOOK_CLUBS: BookClub[] = [
  {
    id: "club-1",
    name: "Midnight Readers",
    coverColor: "#6840ff",
    bookTitle: "The Midnight Library",
    bookId: "s-1",
    creatorId: CURRENT_USER_ID,
    members: [
      {
        id: CURRENT_USER_ID,
        name: "Guest User",
        avatarUrl: undefined,
        progress: 62,
      },
      {
        id: "u-1",
        name: "Maria Clara",
        avatarUrl: "/placeholder.svg?height=100&width=100",
        progress: 78,
      },
      {
        id: "u-2",
        name: "Beatriz",
        avatarUrl: "/placeholder.svg?height=100&width=100",
        progress: 85,
      },
      {
        id: "u-5",
        name: "Maria Emboava",
        avatarUrl: "/placeholder.svg?height=100&width=100",
        progress: 24,
      },
      {
        id: "u-3",
        name: "Maria Luiza Lima",
        avatarUrl: "/placeholder.svg?height=100&width=100",
        progress: 55,
      },
    ],
    posts: SAMPLE_POSTS_CLUB_1,
  },
  {
    id: "club-2",
    name: "Habit Builders",
    coverColor: "#3f6bff",
    bookTitle: "Atomic Habits",
    bookId: "s-2",
    creatorId: "u-4", // Not the current user — admin controls hidden.
    members: [
      {
        id: "u-4",
        name: "Mariangela Consoli",
        avatarUrl: "/placeholder.svg?height=100&width=100",
        progress: 90,
      },
      {
        id: "u-3",
        name: "Maria Luiza Lima",
        avatarUrl: "/placeholder.svg?height=100&width=100",
        progress: 70,
      },
      {
        id: CURRENT_USER_ID,
        name: "Guest User",
        avatarUrl: undefined,
        progress: 35,
      },
      {
        id: "u-1",
        name: "Maria Clara",
        avatarUrl: "/placeholder.svg?height=100&width=100",
        progress: 60,
      },
    ],
    posts: SAMPLE_POSTS_CLUB_2,
  },
]
