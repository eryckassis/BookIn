"use client"

/**
 * PixelTransition
 *
 * Phase-17 — React Bits-style hover/focus transition. On pointer enter (or
 * tap on touch devices), the `firstContent` "dissolves" into a randomised
 * grid of pixels that momentarily paints the container, then clears away
 * to reveal `secondContent`. Leaving the card reverses the animation.
 *
 * GSAP usage notes (see skills: gsap-core / gsap-react):
 *  - All tweens are created inside `useGSAP(..., { scope: containerRef })`
 *    so selectors are scoped to the card and every tween/timeline is
 *    automatically reverted on unmount.
 *  - A module-level `isTouchDevice()` sniff toggles click vs hover
 *    interaction so the effect is keyboard/mouse friendly on desktop and
 *    tap-friendly on mobile.
 *  - Individual pixel elements are created imperatively once (via refs
 *    + `useGSAP`) and re-used for every toggle. We re-run that setup if
 *    the grid size / pixel color changes.
 */

import React, {
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react"
import gsap from "gsap"
import { useGSAP } from "@gsap/react"
import { cn } from "@/lib/utils"

interface PixelTransitionProps {
  firstContent: ReactNode
  secondContent: ReactNode
  gridSize?: number
  pixelColor?: string
  animationStepDuration?: number
  /** When true the effect locks in "second content" after the first toggle. */
  once?: boolean
  className?: string
  style?: CSSProperties
  /**
   * Controls the container height. Accepts any CSS `paddingTop` value
   * (e.g. `"150%"` for a 2:3 poster) so parent grids can drive the
   * aspect ratio. Default mirrors the React Bits example.
   */
  aspectRatio?: string
  /**
   * When true the internal default styling (dark background, white text,
   * rounded corners) is skipped so the caller can drive the look via
   * `className`. Useful when the component is used as a card wrapper.
   */
  unstyled?: boolean
}

const isTouchDevice = (): boolean =>
  typeof window !== "undefined" &&
  ("ontouchstart" in window ||
    navigator.maxTouchPoints > 0 ||
    window.matchMedia("(pointer: coarse)").matches)

export function PixelTransition({
  firstContent,
  secondContent,
  gridSize = 8,
  pixelColor = "currentColor",
  animationStepDuration = 0.35,
  once = false,
  aspectRatio = "150%",
  className = "",
  style = {},
  unstyled = false,
}: PixelTransitionProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const pixelGridRef = useRef<HTMLDivElement | null>(null)
  const activeRef = useRef<HTMLDivElement | null>(null)
  const delayedCallRef = useRef<gsap.core.Tween | null>(null)
  const [isActive, setIsActive] = useState(false)

  /*
   * Build the pixel grid once per `(gridSize, pixelColor)`. Running it
   * inside `useGSAP` with a container scope means any tween created on
   * the pixels is tracked by the same context and reverted on unmount —
   * no orphaned animations if the parent list rerenders.
   */
  useGSAP(
    () => {
      const grid = pixelGridRef.current
      if (!grid) return
      grid.innerHTML = ""
      const cellSize = 100 / gridSize
      for (let row = 0; row < gridSize; row++) {
        for (let col = 0; col < gridSize; col++) {
          const pixel = document.createElement("div")
          pixel.classList.add(
            "pixelated-image-card__pixel",
            "absolute",
            "hidden"
          )
          pixel.style.backgroundColor = pixelColor
          pixel.style.width = `${cellSize}%`
          pixel.style.height = `${cellSize}%`
          pixel.style.left = `${col * cellSize}%`
          pixel.style.top = `${row * cellSize}%`
          grid.appendChild(pixel)
        }
      }
    },
    { dependencies: [gridSize, pixelColor], scope: containerRef }
  )

  /**
   * Run the pixel animation in both directions. Stored outside useGSAP
   * so event handlers can trigger it imperatively; cleanup is still
   * handled globally by the `useGSAP` context scoped to `containerRef`.
   */
  const animatePixels = (activate: boolean) => {
    setIsActive(activate)
    const grid = pixelGridRef.current
    const active = activeRef.current
    if (!grid || !active) return
    const pixels = grid.querySelectorAll<HTMLDivElement>(
      ".pixelated-image-card__pixel"
    )
    if (!pixels.length) return

    gsap.killTweensOf(pixels)
    delayedCallRef.current?.kill()
    gsap.set(pixels, { display: "none" })

    const staggerDuration = animationStepDuration / pixels.length

    // Show pixels in random order → covers the content.
    gsap.to(pixels, {
      display: "block",
      duration: 0,
      stagger: { each: staggerDuration, from: "random" },
    })

    // Flip visibility at the apex of the pixel coverage.
    delayedCallRef.current = gsap.delayedCall(animationStepDuration, () => {
      active.style.display = activate ? "block" : "none"
      active.style.pointerEvents = activate ? "auto" : "none"
    })

    // Hide pixels in random order → reveals the new layer cleanly.
    gsap.to(pixels, {
      display: "none",
      duration: 0,
      delay: animationStepDuration,
      stagger: { each: staggerDuration, from: "random" },
    })
  }

  const handleEnter = () => {
    if (!isActive) animatePixels(true)
  }
  const handleLeave = () => {
    if (isActive && !once) animatePixels(false)
  }
  const handleClick = () => {
    if (isActive && !once) {
      animatePixels(false)
    } else {
      animatePixels(true)
    }
  }

  const touch = isTouchDevice()

  return (
    <div
      ref={containerRef}
      className={cn(
        "relative overflow-hidden",
        !unstyled && "bg-[#222] text-white rounded-[15px]",
        className
      )}
      style={style}
      onMouseEnter={!touch ? handleEnter : undefined}
      onMouseLeave={!touch ? handleLeave : undefined}
      onClick={touch ? handleClick : undefined}
      onFocus={!touch ? handleEnter : undefined}
      onBlur={!touch ? handleLeave : undefined}
      tabIndex={0}
    >
      {/* Intrinsic-ratio spacer so the component works inside grid
          tracks without needing explicit height. */}
      <div style={{ paddingTop: aspectRatio }} aria-hidden="true" />

      {/* First (default) layer */}
      <div
        className="absolute inset-0 w-full h-full"
        aria-hidden={isActive}
      >
        {firstContent}
      </div>

      {/* Second (reveal) layer */}
      <div
        ref={activeRef}
        className="absolute inset-0 w-full h-full z-[2]"
        style={{ display: "none", pointerEvents: "none" }}
        aria-hidden={!isActive}
      >
        {secondContent}
      </div>

      {/* The pixel curtain renders on top of both layers while the
          transition runs. `pointer-events-none` so hover state on the
          actual content is preserved. */}
      <div
        ref={pixelGridRef}
        className="absolute inset-0 w-full h-full pointer-events-none z-[3]"
      />
    </div>
  )
}

export default PixelTransition
