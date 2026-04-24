"use client"

/**
 * ClubRoomView
 *
 * Phase-15 — the "Virtual Room" for a single Book Club. Composition:
 *
 *  ┌────────────────────────────────────────────┐
 *  │ header  — cover image, club name, book     │
 *  │ members — horizontal avatars (admin remove)│
 *  │ progress — collective % read (mock)        │
 *  │ feed    — post composer + discussion list  │
 *  └────────────────────────────────────────────┘
 *
 * Admin affordances (`isAdmin`) are passed in from the store's selector
 * so the Remove-Member button is rendered conditionally. The post
 * composer supports attaching a mocked "Whiteboard link" card — the
 * Phase-15 integration point with the Whiteboard feature.
 */

import { useMemo, useState } from "react"
import {
  ArrowLeft,
  BookOpen,
  Link2,
  Paperclip,
  Send,
  UserMinus,
  Users,
  X,
} from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Progress } from "@/components/ui/progress"
import { cn } from "@/lib/utils"
import type { BookClub, ClubPost } from "@/types/pdf"

interface ClubRoomViewProps {
  club: BookClub
  isAdmin: boolean
  onBack: () => void
  onAddPost: (input: {
    body: string
    whiteboardLink?: ClubPost["whiteboardLink"]
  }) => void
  onRemoveMember: (memberId: string) => void
}

export function ClubRoomView({
  club,
  isAdmin,
  onBack,
  onAddPost,
  onRemoveMember,
}: ClubRoomViewProps) {
  const collectiveProgress = useMemo(() => {
    if (club.members.length === 0) return 0
    const sum = club.members.reduce((a, m) => a + m.progress, 0)
    return Math.round(sum / club.members.length)
  }, [club.members])

  // Mock "% of the club past chapter 5" — any member >= 50 counts as past.
  const pastChapterFive = useMemo(() => {
    if (club.members.length === 0) return 0
    const count = club.members.filter((m) => m.progress >= 50).length
    return Math.round((count / club.members.length) * 100)
  }, [club.members])

  return (
    <div className="pb-24">
      {/* Hero / header */}
      <div
        className="relative h-56 md:h-64"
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
        <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-black/10 to-background" />
        <div className="relative h-full px-8 pt-6 flex flex-col justify-between">
          <button
            type="button"
            onClick={onBack}
            className={cn(
              "self-start inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full",
              "text-xs font-medium text-white/90",
              "bg-black/30 backdrop-blur hover:bg-black/45",
              "transition-colors"
            )}
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            Back to clubs
          </button>
          <div className="text-white pb-2">
            <p className="text-[11px] uppercase tracking-[0.2em] opacity-85 mb-2">
              Book Club
            </p>
            <h1 className="text-4xl md:text-5xl font-light tracking-tight text-balance">
              {club.name}
            </h1>
            <p className="flex items-center gap-2 mt-2 text-sm opacity-90">
              <BookOpen className="w-4 h-4" />
              Reading: <span className="font-medium">{club.bookTitle}</span>
            </p>
          </div>
        </div>
      </div>

      {/* Members strip */}
      <section className="px-8 pt-6">
        <div className="flex items-center justify-between mb-3">
          <h2 className="flex items-center gap-2 text-sm font-medium text-foreground">
            <Users className="w-4 h-4 text-muted-foreground" />
            Members
            <span className="text-xs text-muted-foreground">
              {club.members.length}
            </span>
          </h2>
          {isAdmin && (
            <span className="text-[10px] uppercase tracking-[0.14em] text-[color:var(--sidebar-brand)] bg-[color:var(--sidebar-brand)]/10 px-2 py-1 rounded-full">
              Admin
            </span>
          )}
        </div>
        <div className="flex items-stretch gap-3 overflow-x-auto pb-3">
          {club.members.map((m) => (
            <div
              key={m.id}
              className={cn(
                "group relative shrink-0 flex flex-col items-center gap-1.5",
                "w-20 pt-2"
              )}
            >
              <Avatar className="w-14 h-14">
                <AvatarImage src={m.avatarUrl} alt={m.name} />
                <AvatarFallback className="text-sm bg-muted">
                  {m.name.slice(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <span className="text-xs text-foreground font-medium truncate w-full text-center">
                {m.name.split(" ")[0]}
              </span>
              <span className="text-[10px] text-muted-foreground">
                {m.progress}%
              </span>
              {isAdmin && m.id !== club.creatorId && (
                <button
                  type="button"
                  onClick={() => onRemoveMember(m.id)}
                  className={cn(
                    "absolute top-0 right-1 opacity-0 group-hover:opacity-100",
                    "w-6 h-6 flex items-center justify-center rounded-full",
                    "bg-destructive text-destructive-foreground",
                    "hover:scale-110 transition-all"
                  )}
                  aria-label={`Remove ${m.name} from club`}
                  title="Remove from club"
                >
                  <UserMinus className="w-3 h-3" />
                </button>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Collective progress */}
      <section className="px-8 pt-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <ProgressCard
            label="Club progress"
            value={collectiveProgress}
            hint="Average across all members"
          />
          <ProgressCard
            label="Past Chapter 5"
            value={pastChapterFive}
            hint={`${pastChapterFive}% of the club already read the chapter`}
            accent
          />
          <StatBlock
            label="Discussions"
            value={club.posts.length.toString()}
            hint="Messages posted in the mural"
          />
        </div>
      </section>

      {/* Feed */}
      <section className="px-8 pt-8">
        <h2 className="text-xl font-medium text-foreground mb-4">
          Discussion wall
        </h2>
        <PostComposer onSubmit={onAddPost} />
        <div className="mt-6 space-y-4">
          {club.posts.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8 border border-dashed border-border rounded-xl">
              Nothing here yet — be the first to share your thoughts.
            </p>
          ) : (
            club.posts.map((post) => <PostCard key={post.id} post={post} />)
          )}
        </div>
      </section>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/*                               Subcomponents                                */
/* -------------------------------------------------------------------------- */

function ProgressCard({
  label,
  value,
  hint,
  accent,
}: {
  label: string
  value: number
  hint: string
  accent?: boolean
}) {
  return (
    <article
      className={cn(
        "rounded-2xl border border-border bg-card p-5"
      )}
    >
      <p className="text-[10px] uppercase tracking-[0.14em] text-muted-foreground mb-2">
        {label}
      </p>
      <div className="flex items-baseline gap-2 mb-3">
        <span className="text-4xl font-light tabular-nums text-foreground">
          {value}
        </span>
        <span className="text-sm text-muted-foreground">%</span>
      </div>
      <Progress
        value={value}
        className={cn(
          "h-1.5",
          accent && "[&>div]:bg-[color:var(--sidebar-brand)]"
        )}
      />
      <p className="text-xs text-muted-foreground mt-3">{hint}</p>
    </article>
  )
}

function StatBlock({
  label,
  value,
  hint,
}: {
  label: string
  value: string
  hint: string
}) {
  return (
    <article className="rounded-2xl border border-border bg-card p-5">
      <p className="text-[10px] uppercase tracking-[0.14em] text-muted-foreground mb-2">
        {label}
      </p>
      <div className="text-4xl font-light tabular-nums text-foreground mb-2">
        {value}
      </div>
      <p className="text-xs text-muted-foreground">{hint}</p>
    </article>
  )
}

function PostComposer({
  onSubmit,
}: {
  onSubmit: (input: {
    body: string
    whiteboardLink?: ClubPost["whiteboardLink"]
  }) => void
}) {
  const [body, setBody] = useState("")
  const [attaching, setAttaching] = useState(false)
  const [noteTitle, setNoteTitle] = useState("")
  const [noteSnippet, setNoteSnippet] = useState("")

  const handleSubmit = () => {
    if (!body.trim()) return
    const link =
      attaching && noteTitle.trim()
        ? {
            title: noteTitle.trim(),
            snippet: noteSnippet.trim() || "Whiteboard note",
            updatedAt: new Date().toLocaleDateString(undefined, {
              month: "short",
              day: "numeric",
            }),
          }
        : undefined
    onSubmit({ body: body.trim(), whiteboardLink: link })
    setBody("")
    setAttaching(false)
    setNoteTitle("")
    setNoteSnippet("")
  }

  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder="Share a thought, a quote, or attach a Whiteboard note…"
        rows={3}
        className={cn(
          "w-full bg-transparent text-sm text-foreground placeholder:text-muted-foreground",
          "outline-none resize-none"
        )}
      />
      {attaching && (
        <div className="mt-3 border border-dashed border-[color:var(--sidebar-brand)]/40 rounded-xl p-3 bg-[color:var(--sidebar-brand)]/5 space-y-2">
          <div className="flex items-center justify-between">
            <p className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.14em] text-[color:var(--sidebar-brand)]">
              <Link2 className="w-3 h-3" />
              Whiteboard attachment
            </p>
            <button
              type="button"
              onClick={() => setAttaching(false)}
              className="p-1 rounded-md text-muted-foreground hover:bg-muted"
              aria-label="Remove attachment"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <input
            value={noteTitle}
            onChange={(e) => setNoteTitle(e.target.value)}
            placeholder="Note title (e.g. 'Chapter 5 diagram')"
            className={cn(
              "w-full px-3 py-1.5 rounded-md text-sm",
              "bg-background/60 border border-border",
              "text-foreground placeholder:text-muted-foreground outline-none"
            )}
          />
          <input
            value={noteSnippet}
            onChange={(e) => setNoteSnippet(e.target.value)}
            placeholder="Short preview snippet (optional)"
            className={cn(
              "w-full px-3 py-1.5 rounded-md text-sm",
              "bg-background/60 border border-border",
              "text-foreground placeholder:text-muted-foreground outline-none"
            )}
          />
        </div>
      )}
      <div className="flex items-center justify-between mt-3">
        <button
          type="button"
          onClick={() => setAttaching((v) => !v)}
          className={cn(
            "inline-flex items-center gap-1.5 text-xs",
            attaching
              ? "text-[color:var(--sidebar-brand)]"
              : "text-muted-foreground hover:text-foreground",
            "transition-colors"
          )}
        >
          <Paperclip className="w-3.5 h-3.5" />
          {attaching ? "Attaching whiteboard note" : "Attach Whiteboard note"}
        </button>
        <button
          type="button"
          onClick={handleSubmit}
          disabled={!body.trim()}
          className={cn(
            "inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-sm",
            "bg-foreground text-background font-medium",
            "hover:opacity-90 transition-opacity",
            "disabled:opacity-40 disabled:cursor-not-allowed"
          )}
        >
          <Send className="w-3.5 h-3.5" />
          Post
        </button>
      </div>
    </div>
  )
}

function PostCard({ post }: { post: ClubPost }) {
  return (
    <article className="rounded-2xl border border-border bg-card p-5">
      <header className="flex items-center gap-3 mb-3">
        <Avatar className="w-9 h-9">
          <AvatarImage src={post.authorAvatarUrl} alt={post.authorName} />
          <AvatarFallback className="text-xs bg-muted">
            {post.authorName.slice(0, 2).toUpperCase()}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <p className="text-sm font-medium text-foreground truncate">
            {post.authorName}
          </p>
          <p className="text-[11px] text-muted-foreground">
            {formatRelative(post.createdAt)}
          </p>
        </div>
      </header>
      <p className="text-sm text-foreground leading-relaxed whitespace-pre-wrap">
        {post.body}
      </p>
      {post.whiteboardLink && (
        <div className="mt-3">
          <WhiteboardLinkCard link={post.whiteboardLink} />
        </div>
      )}
    </article>
  )
}

function WhiteboardLinkCard({
  link,
}: {
  link: NonNullable<ClubPost["whiteboardLink"]>
}) {
  return (
    <button
      type="button"
      className={cn(
        "w-full text-left flex items-start gap-3 p-3 rounded-xl",
        "border border-[color:var(--sidebar-brand)]/35",
        "bg-gradient-to-br from-[color:var(--sidebar-brand)]/8 to-transparent",
        "hover:from-[color:var(--sidebar-brand)]/14 transition-colors"
      )}
    >
      <span
        className={cn(
          "flex items-center justify-center w-10 h-10 rounded-md shrink-0",
          "bg-[color:var(--sidebar-brand)]/20 text-[color:var(--sidebar-brand)]"
        )}
      >
        <Link2 className="w-4 h-4" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[10px] uppercase tracking-[0.14em] text-[color:var(--sidebar-brand)] font-medium">
          Whiteboard note
        </p>
        <p className="text-sm font-medium text-foreground truncate">
          {link.title}
        </p>
        <p className="text-xs text-muted-foreground line-clamp-1">
          {link.snippet}
        </p>
      </div>
      <span className="text-[10px] text-muted-foreground shrink-0 pt-1">
        {link.updatedAt}
      </span>
    </button>
  )
}

function formatRelative(date: Date): string {
  const diff = Date.now() - date.getTime()
  const mins = Math.floor(diff / 60_000)
  if (mins < 1) return "just now"
  if (mins < 60) return `${mins}m ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days}d ago`
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" })
}
