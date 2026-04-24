"use client"

import { useEffect, useRef, useState } from "react"

/**
 * useInViewOnce
 *
 * Returns a ref + boolean flag that flips to `true` the first time the
 * observed element intersects the observer root (viewport by default).
 * Once true, the observer is disconnected — perfect for firing one-shot
 * entrance animations or deferring heavy child rendering until the item
 * is visible.
 *
 * The effect re-runs whenever the `root` changes so it correctly handles
 * cases where the scroll container ref is resolved after the initial
 * render (e.g. the container is inside a conditionally-rendered / hidden
 * subtree at mount time).
 *
 * Single Responsibility: viewport detection only. No animation logic
 * inside so we can reuse it with GSAP, Motion, or plain Tailwind classes.
 */
export function useInViewOnce<T extends Element = HTMLElement>(
  options: IntersectionObserverInit = {
    rootMargin: "0px 0px -10% 0px",
    threshold: 0.1,
  }
) {
  const ref = useRef<T | null>(null)
  const [inView, setInView] = useState(false)

  // Destructure to a stable dep list — serialising the full options
  // object would cause a new effect run on every render.
  const root = options.root ?? null
  const rootMargin = options.rootMargin ?? "0px"
  const threshold = options.threshold ?? 0

  useEffect(() => {
    const node = ref.current
    if (!node || inView) return

    // Graceful fallback when IO isn't available.
    if (typeof IntersectionObserver === "undefined") {
      setInView(true)
      return
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setInView(true)
            observer.disconnect()
            break
          }
        }
      },
      { root, rootMargin, threshold }
    )

    observer.observe(node)
    return () => observer.disconnect()
  }, [root, rootMargin, threshold, inView])

  return { ref, inView }
}
