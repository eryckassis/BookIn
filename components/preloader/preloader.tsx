"use client"

import { useRef } from "react"
import { useGSAP } from "@gsap/react"
import gsap from "gsap"
import { CustomEase } from "gsap/CustomEase"
import { cn } from "@/lib/utils"

// Register plugins once. CustomEase.create is idempotent by name, so repeated
// hot-reloads won't leak definitions.
gsap.registerPlugin(useGSAP, CustomEase)

if (typeof window !== "undefined") {
  CustomEase.create(
    "stutterEase",
    "M0,0 C0,0 0.052,0.1 0.152,0.1 0.242,0.1 0.299,0.349 0.399,0.349 0.586,0.349 0.569,0.596 0.67,0.624 0.842,0.671 0.95,0.95 1,1"
  )
}

interface PreloaderProps {
  /** Fired once the full timeline finishes — parent should unmount us then. */
  onComplete: () => void
  /** Text displayed and char-animated in the logo area. */
  logoText?: string
}

/**
 * Global Preloader
 *
 * Reproduces the Osmo / Ironstride preloader sequence with GSAP:
 *   1. A thin white bar expands horizontally (stutterEase) across a dark plate.
 *   2. Every logo character slides up from below the baseline (staggered).
 *   3. An SVG-masked dark overlay explodes outwards (scale 3) revealing the UI.
 *   4. Everything fades to opacity 0 in parallel with the mask explosion.
 *
 * All node references use useRef + useGSAP scope — no global selectors, so the
 * component is safe to mount/unmount and to run alongside other GSAP work.
 *
 * SplitText (a premium plugin) is replaced with a plain React char-split +
 * overflow-hidden wrappers, giving the same "letters rising into view" effect
 * without requiring a paid license.
 */
export function Preloader({ onComplete, logoText = "OSMO" }: PreloaderProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const maskRef = useRef<HTMLDivElement>(null)
  const progressBarRef = useRef<HTMLDivElement>(null)
  const bgRef = useRef<HTMLDivElement>(null)
  const logoRef = useRef<HTMLDivElement>(null)
  // Inner spans that actually translate; outer spans clip overflow.
  const letterRefs = useRef<Array<HTMLSpanElement | null>>([])

  useGSAP(
    () => {
      const letters = letterRefs.current.filter(Boolean) as HTMLSpanElement[]

      // Pre-position letters below the clip so the reveal looks crisp on frame 1.
      gsap.set(letters, { yPercent: 110 })

      const tl = gsap.timeline({
        onComplete: () => {
          // Defer to next tick so GSAP fully finishes the last tween before
          // React tears the tree down.
          requestAnimationFrame(() => onComplete())
        },
      })

      // 1. Letters rise into view while the progress bar starts expanding.
      tl.to(
        letters,
        {
          yPercent: 0,
          duration: 0.9,
          ease: "power3.out",
          stagger: 0.05,
        },
        0
      )

      // 2. White progress bar expands left-to-right with the stuttered ease.
      tl.to(
        bgRef.current,
        {
          scaleX: 1,
          ease: "stutterEase",
          duration: 2.8,
        },
        0
      )

      // 3. Mask explodes outwards, uncovering the app behind it.
      tl.to(maskRef.current, {
        scale: 3,
        duration: 0.9,
        ease: "expoScale(0.5,7,power1.in)",
      })

      // 4. Simultaneously fade every visible layer out so the final frame is clear.
      tl.to(
        [bgRef.current, logoRef.current, progressBarRef.current],
        {
          opacity: 0,
          duration: 0.85,
          ease: "power2.inOut",
        },
        "<"
      )
    },
    { scope: rootRef }
  )

  const chars = logoText.split("")

  return (
    <div ref={rootRef} aria-hidden="true" className="contents">
      {/* --- Progress bar plate + logo (z-100) --- */}
      <div
        ref={progressBarRef}
        className={cn(
          "fixed inset-0 z-[100] h-[100svh] w-full overflow-hidden",
          "pointer-events-none"
        )}
        style={{ backgroundColor: "#2D2925" }}
      >
        {/* Expanding white fill. scaleX starts at 0.2 and tweens to 1. */}
        <div
          ref={bgRef}
          className="absolute inset-0 origin-left"
          style={{ backgroundColor: "#ffffff", transform: "scaleX(0.2)" }}
        />

        {/* Logo uses mix-blend-mode: difference so letters invert against
            whichever layer (dark plate or white fill) is currently behind. */}
        <div
          ref={logoRef}
          className="absolute inset-0 flex items-center justify-center"
        >
          <p
            className="text-center font-sans font-medium tracking-tight text-5xl md:text-7xl lg:text-8xl"
            style={{ color: "#ffffff", mixBlendMode: "difference" }}
          >
            {chars.map((char, i) => (
              <span
                // Outer span: stays in place, clips the inner translation.
                key={`${char}-${i}`}
                className="inline-block overflow-hidden align-bottom leading-none pb-[0.08em]"
              >
                <span
                  // Inner span: animated by GSAP (yPercent 110 -> 0).
                  ref={(el) => {
                    letterRefs.current[i] = el
                  }}
                  className="inline-block will-change-transform"
                >
                  {char === " " ? "\u00A0" : char}
                </span>
              </span>
            ))}
          </p>
        </div>
      </div>

      {/* --- Masked overlay (z-100) ---
          The dark color fills the viewport EXCEPT the SVG-shaped hole in the
          center (mask-composite: subtract). When the whole layer scales up x3,
          the "hole" explodes outwards and reveals the app behind. */}
      <div
        ref={maskRef}
        className={cn(
          "fixed inset-0 z-[100] h-[100svh] w-full",
          "pointer-events-none"
        )}
        style={{
          backgroundColor: "#1C1917",
          // Standard spec
          maskImage:
            "linear-gradient(#fff, #fff), url('https://ik.imagekit.io/kg2nszxjp/ironstride-preloader/preloader-mask.svg')",
          maskRepeat: "no-repeat, no-repeat",
          maskPosition: "center, center",
          maskSize: "100% 100%, 40% auto",
          maskComposite: "subtract",
          // WebKit fallback — note: webkit uses "source-out" to mean the same thing
          WebkitMaskImage:
            "linear-gradient(#fff, #fff), url('https://ik.imagekit.io/kg2nszxjp/ironstride-preloader/preloader-mask.svg')",
          WebkitMaskRepeat: "no-repeat, no-repeat",
          WebkitMaskPosition: "center, center",
          WebkitMaskSize: "100% 100%, 40% auto",
          WebkitMaskComposite: "source-out",
        }}
      />
    </div>
  )
}
