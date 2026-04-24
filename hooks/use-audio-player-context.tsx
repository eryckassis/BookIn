"use client"

/**
 * AudioPlayerProvider / useAudioPlayerContext
 *
 * Phase-18 — "Audio & Acessibilidade" Text-to-Speech player.
 *
 * A single audio-player state machine lifted to Context so the global
 * bottom-docked `<AudioPlayer>` bar can survive every route change and
 * any component (e.g. the PDF toolbar's "Play audiobook" button) can
 * dispatch `playDocument(doc)` without prop drilling.
 *
 * The logic is **simulated** on purpose: the product spec asks us to
 * leave the structure ready for a future TTS stream without actually
 * playing audio yet. We therefore model:
 *
 *   - `track`        — currently selected audiobook (null = player hidden)
 *   - `isPlaying`    — whether the fake timeline is currently ticking
 *   - `position` (s) — elapsed seconds of playback
 *   - `duration` (s) — total length of the "track" (mocked per PDF)
 *   - `volume` (0-1) — 0 = mute, 1 = full
 *   - `isMuted`      — true when volume is forced to 0 via the mute toggle
 *
 * A 250 ms `setInterval` owned by the provider advances `position` when
 * `isPlaying && !isMuted` is true — 4 ticks / sec so the progress bar
 * feels smooth without burning CPU. Reaching `duration` auto-pauses.
 *
 * When a real backend is plugged in, swap `useEffect(tick)` for the
 * HTMLMediaElement `timeupdate` event and keep the rest of the API
 * intact — component consumers will not need to change.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react"
import type { PDFDocument } from "@/types/pdf"

/* -------------------------------------------------------------------------- */
/*                                    Types                                    */
/* -------------------------------------------------------------------------- */

export interface AudioTrack {
  id: string
  title: string
  author?: string
  thumbnail?: string
  /** Stretched mock duration in seconds — roughly ~5 minutes (291 s). */
  duration: number
}

export interface UseAudioPlayerReturn {
  track: AudioTrack | null
  isPlaying: boolean
  position: number
  duration: number
  volume: number
  isMuted: boolean
  /** 0–1 derived convenience value for the progress bar. */
  progress: number

  /* Actions */
  playDocument: (doc: PDFDocument) => void
  togglePlay: () => void
  stop: () => void
  seek: (seconds: number) => void
  seekBy: (deltaSeconds: number) => void
  setVolume: (volume: number) => void
  toggleMute: () => void
}

const AudioPlayerContext = createContext<UseAudioPlayerReturn | null>(null)

/** Sensible default so unmounted players still look "normal". */
const DEFAULT_VOLUME = 0.75

/**
 * Deterministic mock duration for a book — between 3 and 9 minutes based
 * on a cheap hash of the id. Stable across remounts (so the timeline
 * doesn't jump) and varied enough to feel alive.
 */
function mockDuration(id: string): number {
  let hash = 0
  for (let i = 0; i < id.length; i++) {
    hash = (hash * 31 + id.charCodeAt(i)) | 0
  }
  const abs = Math.abs(hash)
  return 180 + (abs % 360) // 180..539 seconds
}

/* -------------------------------------------------------------------------- */
/*                                  Provider                                   */
/* -------------------------------------------------------------------------- */

export function AudioPlayerProvider({ children }: { children: ReactNode }) {
  const [track, setTrack] = useState<AudioTrack | null>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [position, setPosition] = useState(0)
  const [volume, setVolumeState] = useState(DEFAULT_VOLUME)
  const [isMuted, setIsMuted] = useState(false)

  const duration = track?.duration ?? 0
  const progress = duration > 0 ? position / duration : 0

  /**
   * Fake playback timer. Ticks 4 times per second while playing so the
   * UI timeline feels continuous. Pauses automatically at end of track.
   */
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null)
  useEffect(() => {
    if (!isPlaying || !track) {
      if (tickRef.current !== null) {
        clearInterval(tickRef.current)
        tickRef.current = null
      }
      return
    }
    tickRef.current = setInterval(() => {
      setPosition((prev) => {
        const next = prev + 0.25
        if (next >= duration) {
          // Auto-stop at the end. We let the track object stick around
          // so the UI can show the finished timeline + allow replay.
          setIsPlaying(false)
          return duration
        }
        return next
      })
    }, 250)
    return () => {
      if (tickRef.current !== null) {
        clearInterval(tickRef.current)
        tickRef.current = null
      }
    }
  }, [isPlaying, track, duration])

  /* --------------------------------- Actions -------------------------------- */

  const playDocument = useCallback((doc: PDFDocument) => {
    const next: AudioTrack = {
      id: doc.id,
      title: doc.name,
      author: doc.author,
      thumbnail: doc.thumbnail,
      duration: mockDuration(doc.id),
    }
    setTrack((prev) => {
      // Same doc → just resume from current position instead of
      // resetting — matches user expectation ("replay" should be a
      // deliberate seek-to-zero).
      if (prev && prev.id === next.id) return prev
      setPosition(0)
      return next
    })
    setIsPlaying(true)
  }, [])

  const togglePlay = useCallback(() => {
    setIsPlaying((v) => (track ? !v : false))
  }, [track])

  const stop = useCallback(() => {
    setIsPlaying(false)
    setTrack(null)
    setPosition(0)
  }, [])

  const seek = useCallback(
    (seconds: number) => {
      if (!track) return
      setPosition(Math.max(0, Math.min(track.duration, seconds)))
    },
    [track]
  )

  const seekBy = useCallback(
    (delta: number) => {
      if (!track) return
      setPosition((prev) =>
        Math.max(0, Math.min(track.duration, prev + delta))
      )
    },
    [track]
  )

  const setVolume = useCallback((next: number) => {
    const clamped = Math.max(0, Math.min(1, next))
    setVolumeState(clamped)
    // Tapping the slider up from zero auto-unmutes — aligns with the
    // behaviour of every mainstream media player.
    if (clamped > 0) setIsMuted(false)
  }, [])

  const toggleMute = useCallback(() => {
    setIsMuted((v) => !v)
  }, [])

  /* --------------------------------- Value ---------------------------------- */

  const value = useMemo<UseAudioPlayerReturn>(
    () => ({
      track,
      isPlaying,
      position,
      duration,
      volume,
      isMuted,
      progress,
      playDocument,
      togglePlay,
      stop,
      seek,
      seekBy,
      setVolume,
      toggleMute,
    }),
    [
      track,
      isPlaying,
      position,
      duration,
      volume,
      isMuted,
      progress,
      playDocument,
      togglePlay,
      stop,
      seek,
      seekBy,
      setVolume,
      toggleMute,
    ]
  )

  return (
    <AudioPlayerContext.Provider value={value}>
      {children}
    </AudioPlayerContext.Provider>
  )
}

/* -------------------------------------------------------------------------- */
/*                                 Consumer hook                               */
/* -------------------------------------------------------------------------- */

export function useAudioPlayerContext(): UseAudioPlayerReturn {
  const value = useContext(AudioPlayerContext)
  if (!value) {
    throw new Error(
      "useAudioPlayerContext must be called inside <AudioPlayerProvider>."
    )
  }
  return value
}
