"use client"

import { useEffect, type ReactNode } from "react"
import Lenis from "lenis"
import gsap from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"

gsap.registerPlugin(ScrollTrigger)

/**
 * SmoothScroll
 *
 * Client-only provider that boots a single Lenis instance for the page and
 * wires it into GSAP's ticker + ScrollTrigger so that any ScrollTrigger-
 * driven animations (e.g. the giant "OSMO" letters reveal in <Footer />)
 * stay in sync with Lenis' smoothed scroll position.
 *
 * Important implementation notes:
 *   - We drive Lenis from GSAP's ticker instead of requestAnimationFrame so
 *     ScrollTrigger and Lenis share a single frame clock. This avoids jitter
 *     and "double scroll" issues.
 *   - We disable GSAP's lag smoothing (it causes visible stutter when paired
 *     with Lenis).
 *   - On every Lenis scroll we call `ScrollTrigger.update()` so triggers fire
 *     against the correct, smoothed Y position.
 */
export function SmoothScroll({ children }: { children: ReactNode }) {
  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: "vertical",
      gestureOrientation: "vertical",
      smoothWheel: true,
      touchMultiplier: 2,
    })

    // Keep ScrollTrigger in sync with Lenis' smoothed scroll position.
    lenis.on("scroll", ScrollTrigger.update)

    // Drive Lenis from GSAP's ticker (shared clock with ScrollTrigger).
    const update = (time: number) => {
      // GSAP passes time in seconds; Lenis expects milliseconds.
      lenis.raf(time * 1000)
    }
    gsap.ticker.add(update)
    gsap.ticker.lagSmoothing(0)

    return () => {
      gsap.ticker.remove(update)
      lenis.destroy()
    }
  }, [])

  return <>{children}</>
}
