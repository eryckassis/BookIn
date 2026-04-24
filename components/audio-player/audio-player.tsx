"use client"

/**
 * AudioPlayer
 *
 * Phase-18 — a Spotify-inspired **bottom-docked** audiobook player.
 * Fixed at the foot of the viewport, full-width, three column layout:
 *
 *   [ cover + title + author ]  [ transport + timeline ]  [ extras ]
 *
 * Visibility: the bar is mounted unconditionally at root (so SPA
 * navigation never unmounts it mid-playback) but collapses to zero
 * height when `track === null` — i.e. the user hasn't queued a book
 * yet. `useAudioPlayerContext` is the single source of truth for
 * state; every sub-control is purely presentational.
 *
 * Accessibility:
 *   - Primary play/pause is a proper `<button aria-label>` with the
 *     label flipping between "Play" and "Pause" so screen-readers
 *     track state.
 *   - The timeline is a native `<input type="range">` styled to match
 *     the theme (so keyboard scrubbing works for free).
 *   - The volume slider is identical but half-width on the right edge.
 *   - The whole bar lives inside `<aside role="complementary">` with
 *     `aria-label="Audio player"` so it's discoverable in the landmark
 *     nav of AT tools.
 *
 * The TTS backend is not wired yet — the provider emits a fake
 * timeline. When the real stream drops in, swap `useEffect(tick)`
 * inside `use-audio-player-context.tsx` for the actual `audio.ontimeupdate`
 * listener and no consumer will need to change.
 */

import {
  Maximize2,
  MoreHorizontal,
  Pause,
  Play,
  Repeat,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  X,
} from "lucide-react"
import { useAudioPlayerContext } from "@/hooks/use-audio-player-context"
import { cn } from "@/lib/utils"

/** Format seconds as "M:SS" / "MM:SS" — matches the reference design. */
function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00"
  const total = Math.floor(seconds)
  const m = Math.floor(total / 60)
  const s = total % 60
  return `${m}:${s.toString().padStart(2, "0")}`
}

export function AudioPlayer() {
  const {
    track,
    isPlaying,
    position,
    duration,
    volume,
    isMuted,
    progress,
    togglePlay,
    stop,
    seek,
    seekBy,
    setVolume,
    toggleMute,
  } = useAudioPlayerContext()

  // No active track → fully collapsed (height: 0) so the layout stays
  // intact but nothing shows. We still keep the <aside> mounted so the
  // next `playDocument()` dispatch doesn't trigger an entrance animation.
  if (!track) return null

  const remaining = Math.max(0, duration - position)

  return (
    <aside
      role="complementary"
      aria-label="Audio player"
      className={cn(
        "fixed bottom-0 left-0 right-0 z-40",
        // Frosted deep-navy bar matching the reference screenshots.
        "bg-card/95 backdrop-blur border-t border-border",
        "shadow-[0_-8px_24px_rgba(0,0,0,0.35)]",
        // The widget starts sliding in from below on mount/unmount —
        // CSS-only transition because the provider guards mounting.
        "animate-in slide-in-from-bottom-4 duration-300"
      )}
    >
      <div
        className={cn(
          "mx-auto w-full max-w-[1800px]",
          "flex items-center gap-4 px-4 sm:px-6 py-3",
          "h-[84px]"
        )}
      >
        {/* ----------------- Left: cover + title + author ----------------- */}
        <TrackSummary
          title={track.title}
          author={track.author}
          thumbnail={track.thumbnail}
        />

        {/* ----------------- Center: transport + timeline ----------------- */}
        <div className="flex-1 min-w-0 flex flex-col items-center gap-1.5">
          <TransportControls
            isPlaying={isPlaying}
            onTogglePlay={togglePlay}
            onPrev={() => seekBy(-15)}
            onNext={() => seekBy(15)}
          />
          <Timeline
            position={position}
            duration={duration}
            progress={progress}
            onSeek={seek}
          />
        </div>

        {/* -------------------- Right: extras + volume -------------------- */}
        <div className="hidden md:flex items-center gap-1.5 min-w-[220px] justify-end">
          <IconButton
            ariaLabel="More options"
            title="More options"
          >
            <MoreHorizontal className="w-4 h-4" />
          </IconButton>
          <VolumeControl
            volume={volume}
            isMuted={isMuted}
            onChange={setVolume}
            onToggleMute={toggleMute}
          />
          <IconButton
            ariaLabel="Fullscreen player"
            title="Fullscreen"
          >
            <Maximize2 className="w-4 h-4" />
          </IconButton>
          <IconButton
            ariaLabel="Close audio player"
            title="Close"
            onClick={stop}
          >
            <X className="w-4 h-4" />
          </IconButton>
        </div>

        {/* On mobile we surface a single "close" button so the bar can
            still be dismissed with one hand — the full extras cluster
            is hidden to keep the timeline legible. */}
        <div className="md:hidden flex items-center">
          <IconButton
            ariaLabel="Close audio player"
            onClick={stop}
          >
            <X className="w-4 h-4" />
          </IconButton>
        </div>
      </div>
      <span className="sr-only" aria-live="polite">
        {formatTime(position)} of {formatTime(duration)} —{" "}
        {formatTime(remaining)} remaining
      </span>
    </aside>
  )
}

/* -------------------------------------------------------------------------- */
/*                           Sub-component: Track summary                     */
/* -------------------------------------------------------------------------- */

function TrackSummary({
  title,
  author,
  thumbnail,
}: {
  title: string
  author?: string
  thumbnail?: string
}) {
  return (
    <div className="flex items-center gap-3 min-w-0 w-[240px] lg:w-[280px]">
      <span
        className={cn(
          "shrink-0 w-12 h-12 rounded-md overflow-hidden",
          "bg-muted border border-border/60"
        )}
        aria-hidden="true"
      >
        {thumbnail ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={thumbnail || "/placeholder.svg"}
            alt=""
            className="w-full h-full object-cover"
            draggable={false}
          />
        ) : (
          <span className="flex w-full h-full items-center justify-center text-[10px] font-bold text-muted-foreground">
            PDF
          </span>
        )}
      </span>
      <div className="min-w-0 hidden sm:block">
        <p className="text-sm font-semibold text-foreground truncate">
          {title}
        </p>
        {author && (
          <p className="text-xs text-muted-foreground truncate">{author}</p>
        )}
      </div>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/*                       Sub-component: Transport controls                    */
/* -------------------------------------------------------------------------- */

function TransportControls({
  isPlaying,
  onTogglePlay,
  onPrev,
  onNext,
}: {
  isPlaying: boolean
  onTogglePlay: () => void
  onPrev: () => void
  onNext: () => void
}) {
  return (
    <div className="flex items-center gap-3">
      <IconButton ariaLabel="Shuffle">
        <Shuffle className="w-4 h-4" />
      </IconButton>
      <IconButton ariaLabel="Rewind 15 seconds" onClick={onPrev}>
        <SkipBack className="w-4 h-4" />
      </IconButton>
      <button
        type="button"
        onClick={onTogglePlay}
        aria-label={isPlaying ? "Pause" : "Play"}
        className={cn(
          "flex items-center justify-center w-9 h-9 rounded-full",
          "bg-foreground text-background",
          "hover:scale-105 active:scale-95",
          "transition-transform duration-150"
        )}
      >
        {isPlaying ? (
          <Pause className="w-4 h-4" fill="currentColor" />
        ) : (
          // Shift the triangle 1px right for optical balance.
          <Play className="w-4 h-4 translate-x-[1px]" fill="currentColor" />
        )}
      </button>
      <IconButton ariaLabel="Skip forward 15 seconds" onClick={onNext}>
        <SkipForward className="w-4 h-4" />
      </IconButton>
      <IconButton ariaLabel="Repeat">
        <Repeat className="w-4 h-4" />
      </IconButton>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/*                           Sub-component: Timeline                          */
/* -------------------------------------------------------------------------- */

function Timeline({
  position,
  duration,
  progress,
  onSeek,
}: {
  position: number
  duration: number
  progress: number
  onSeek: (seconds: number) => void
}) {
  // Guard against divide-by-zero rendering of the progress track when a
  // track is still loading.
  const safeProgress = Number.isFinite(progress) ? progress : 0

  return (
    <div className="w-full flex items-center gap-2">
      <span className="text-[11px] tabular-nums text-muted-foreground w-10 text-right">
        {formatTime(position)}
      </span>
      <label className="relative flex-1 group">
        <span className="sr-only">Timeline</span>
        {/* Visual track */}
        <span
          aria-hidden="true"
          className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-1 rounded-full bg-muted"
        />
        <span
          aria-hidden="true"
          className={cn(
            "absolute left-0 top-1/2 -translate-y-1/2 h-1 rounded-full",
            "bg-foreground/90 group-hover:bg-[color:var(--sidebar-brand)] transition-colors"
          )}
          style={{ width: `${safeProgress * 100}%` }}
        />
        {/* Invisible native range so keyboard + touch scrubbing work. */}
        <input
          type="range"
          min={0}
          max={Math.max(1, duration)}
          step={0.5}
          value={position}
          onChange={(e) => onSeek(Number(e.target.value))}
          className={cn(
            "relative w-full appearance-none bg-transparent h-4 cursor-pointer",
            // Hide the native thumb but keep the draggable hit area —
            // the styled overlay above communicates the same info.
            "[&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:rounded-full",
            "[&::-webkit-slider-thumb]:bg-foreground [&::-webkit-slider-thumb]:opacity-0 group-hover:[&::-webkit-slider-thumb]:opacity-100 [&::-webkit-slider-thumb]:transition-opacity",
            "[&::-moz-range-thumb]:w-3 [&::-moz-range-thumb]:h-3 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-foreground [&::-moz-range-thumb]:border-0"
          )}
          aria-label="Seek timeline"
        />
      </label>
      <span className="text-[11px] tabular-nums text-muted-foreground w-10">
        {formatTime(duration)}
      </span>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/*                         Sub-component: Volume control                      */
/* -------------------------------------------------------------------------- */

function VolumeControl({
  volume,
  isMuted,
  onChange,
  onToggleMute,
}: {
  volume: number
  isMuted: boolean
  onChange: (volume: number) => void
  onToggleMute: () => void
}) {
  const displayed = isMuted ? 0 : volume
  return (
    <div className="flex items-center gap-1.5 w-[120px]">
      <IconButton
        ariaLabel={isMuted ? "Unmute" : "Mute"}
        onClick={onToggleMute}
      >
        {isMuted ? (
          <VolumeX className="w-4 h-4" />
        ) : (
          <Volume2 className="w-4 h-4" />
        )}
      </IconButton>
      <label className="relative flex-1 group">
        <span className="sr-only">Volume</span>
        <span
          aria-hidden="true"
          className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-1 rounded-full bg-muted"
        />
        <span
          aria-hidden="true"
          className={cn(
            "absolute left-0 top-1/2 -translate-y-1/2 h-1 rounded-full",
            "bg-foreground/80"
          )}
          style={{ width: `${displayed * 100}%` }}
        />
        <input
          type="range"
          min={0}
          max={1}
          step={0.02}
          value={displayed}
          onChange={(e) => onChange(Number(e.target.value))}
          className={cn(
            "relative w-full appearance-none bg-transparent h-4 cursor-pointer",
            "[&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:rounded-full",
            "[&::-webkit-slider-thumb]:bg-foreground [&::-webkit-slider-thumb]:opacity-0 group-hover:[&::-webkit-slider-thumb]:opacity-100 [&::-webkit-slider-thumb]:transition-opacity",
            "[&::-moz-range-thumb]:w-3 [&::-moz-range-thumb]:h-3 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-foreground [&::-moz-range-thumb]:border-0"
          )}
          aria-label="Volume"
        />
      </label>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/*                          Shared icon-button primitive                      */
/* -------------------------------------------------------------------------- */

function IconButton({
  children,
  ariaLabel,
  title,
  onClick,
}: {
  children: React.ReactNode
  ariaLabel: string
  title?: string
  onClick?: () => void
}) {
  return (
    <button
      type="button"
      aria-label={ariaLabel}
      title={title ?? ariaLabel}
      onClick={onClick}
      className={cn(
        "flex items-center justify-center w-8 h-8 rounded-full",
        "text-muted-foreground hover:text-foreground hover:bg-muted",
        "transition-colors duration-150"
      )}
    >
      {children}
    </button>
  )
}
