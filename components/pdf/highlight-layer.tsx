"use client"

/**
 * HighlightLayer
 *
 * A thin annotation overlay painted on top of a react-pdf <Page>. It
 * follows the same approach used by `react-pdf-highlighter`:
 *   1. Rely on pdf.js' TextLayer (already rendered by react-pdf when
 *      `renderTextLayer` is true) for accurate, font-aware selection.
 *   2. When the highlighter tool is active, capture the user's
 *      `window.getSelection()` on mouseup.
 *   3. Extract the text rects via `range.getClientRects()`, convert them
 *      into page-relative fractions (0..1) so they are zoom-independent,
 *      and hand them to the store.
 *   4. Re-render the stored rects as absolutely positioned, translucent
 *      colored boxes scaled to the page's current rendered size.
 *
 * The layer is decoupled from the store so the viewer keeps ownership of
 * persistence (DRY / SRP).
 */

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent,
  type RefObject,
} from "react"
import type {
  HighlightTool,
  NormalizedRect,
  PDFHighlight,
} from "@/hooks/use-pdf-highlights"

interface HighlightLayerProps {
  pageNumber: number
  highlights: PDFHighlight[]
  tool: HighlightTool
  /**
   * Current zoom. Only used as an effect dependency so the layer re-
   * measures the page element after react-pdf re-renders it.
   */
  scale: number
  onAddHighlight: (rects: NormalizedRect[]) => void
  onRemoveHighlight: (id: string) => void
  /**
   * Ref to the element that wraps the react-pdf <Page>. The layer
   * queries its `.react-pdf__Page` descendant for dimensions and its
   * `.react-pdf__Page__textContent` descendant for the selection target.
   */
  pageWrapperRef: RefObject<HTMLDivElement | null>
}

/**
 * Small helpers to keep the capture logic readable.
 */
const MIN_RECT_SIDE = 2 // px, filters out empty selection artefacts

export function HighlightLayer({
  pageNumber,
  highlights,
  tool,
  scale,
  onAddHighlight,
  onRemoveHighlight,
  pageWrapperRef,
}: HighlightLayerProps) {
  const [size, setSize] = useState<{ width: number; height: number } | null>(
    null
  )
  // Guards against re-entrant selection capture when the user clicks
  // INSIDE the overlay (e.g. eraser). Without it, a click on an existing
  // highlight would collapse the browser selection, which our mouseup
  // listener could then misinterpret.
  const suppressNextCaptureRef = useRef(false)

  /* -------------------------------------------------------------------- */
  /*                      Measure the rendered page                        */
  /* -------------------------------------------------------------------- */
  useLayoutEffect(() => {
    const wrapper = pageWrapperRef.current
    if (!wrapper) return
    const pageEl = wrapper.querySelector<HTMLElement>(".react-pdf__Page")
    if (!pageEl) return

    const updateSize = () => {
      setSize({ width: pageEl.clientWidth, height: pageEl.clientHeight })
    }
    updateSize()

    const resizeObs = new ResizeObserver(updateSize)
    resizeObs.observe(pageEl)

    // The text layer is laid out asynchronously by pdf.js after the canvas
    // has rendered; poll once to catch its final size.
    const t = window.setTimeout(updateSize, 50)

    return () => {
      resizeObs.disconnect()
      window.clearTimeout(t)
    }
  }, [pageWrapperRef, pageNumber, scale])

  /* -------------------------------------------------------------------- */
  /*                   Capture selection → add highlight                   */
  /* -------------------------------------------------------------------- */
  const captureSelection = useCallback(() => {
    if (tool !== "highlight") return
    const wrapper = pageWrapperRef.current
    if (!wrapper) return

    const selection = window.getSelection()
    if (!selection || selection.isCollapsed || selection.rangeCount === 0) {
      return
    }

    const range = selection.getRangeAt(0)
    if (range.collapsed) return

    // Ensure the selection actually started inside THIS page's text layer.
    const textLayer = wrapper.querySelector(".react-pdf__Page__textContent")
    if (!textLayer) return
    const anchorNode = selection.anchorNode
    if (!anchorNode || !textLayer.contains(anchorNode)) return

    const pageEl = wrapper.querySelector<HTMLElement>(".react-pdf__Page")
    if (!pageEl) return
    const pageRect = pageEl.getBoundingClientRect()
    if (pageRect.width === 0 || pageRect.height === 0) return

    const clientRects = Array.from(range.getClientRects())
    const normalized: NormalizedRect[] = clientRects
      .filter((r) => r.width > MIN_RECT_SIDE && r.height > MIN_RECT_SIDE)
      .map((r) => ({
        x: (r.left - pageRect.left) / pageRect.width,
        y: (r.top - pageRect.top) / pageRect.height,
        width: r.width / pageRect.width,
        height: r.height / pageRect.height,
      }))
      // Allow a small overshoot (rounding tolerance) but reject anything
      // that escaped the page entirely.
      .filter(
        (r) =>
          r.x >= -0.02 &&
          r.y >= -0.02 &&
          r.x + r.width <= 1.05 &&
          r.y + r.height <= 1.05
      )

    if (normalized.length === 0) return

    onAddHighlight(normalized)
    selection.removeAllRanges()
  }, [tool, pageWrapperRef, onAddHighlight])

  useEffect(() => {
    if (tool !== "highlight") return
    const wrapper = pageWrapperRef.current
    if (!wrapper) return

    const onMouseUp = () => {
      if (suppressNextCaptureRef.current) {
        suppressNextCaptureRef.current = false
        return
      }
      // Defer so the browser has finished updating the Selection object.
      window.setTimeout(captureSelection, 0)
    }
    wrapper.addEventListener("mouseup", onMouseUp)
    return () => wrapper.removeEventListener("mouseup", onMouseUp)
  }, [tool, pageWrapperRef, captureSelection])

  /* -------------------------------------------------------------------- */
  /*                            Render overlay                             */
  /* -------------------------------------------------------------------- */
  if (!size) return null

  const eraserActive = tool === "eraser"

  return (
    <div
      // `inset-0` sits flush with the wrapper which itself matches the
      // page element's bounds (we keep them the same size below).
      className="absolute inset-0 pointer-events-none"
      aria-hidden="true"
    >
      {highlights.map((h) =>
        h.rects.map((r, idx) => {
          const left = r.x * size.width
          const top = r.y * size.height
          const width = r.width * size.width
          const height = r.height * size.height
          const onClick = eraserActive
            ? (e: MouseEvent<HTMLDivElement>) => {
                e.stopPropagation()
                suppressNextCaptureRef.current = true
                onRemoveHighlight(h.id)
              }
            : undefined
          return (
            <div
              key={`${h.id}-${idx}`}
              data-highlight-id={h.id}
              onClick={onClick}
              onMouseDown={
                eraserActive
                  ? (e) => {
                      // Prevent the eraser click from initiating a text
                      // selection that would immediately be captured as
                      // a new highlight on mouseup.
                      e.preventDefault()
                      e.stopPropagation()
                      suppressNextCaptureRef.current = true
                    }
                  : undefined
              }
              style={{
                position: "absolute",
                left,
                top,
                width,
                height,
                backgroundColor: h.color,
                opacity: eraserActive ? 0.55 : 0.38,
                borderRadius: 2,
                // `multiply` keeps the underlying glyphs legible through
                // the tint — the classic paper-highlighter look.
                mixBlendMode: "multiply",
                pointerEvents: eraserActive ? "auto" : "none",
                cursor: eraserActive ? "pointer" : "default",
                transition: "opacity 120ms ease",
                outline: eraserActive
                  ? "1px dashed rgba(0,0,0,0.35)"
                  : "none",
              }}
              title={eraserActive ? "Remove highlight" : undefined}
            />
          )
        })
      )}
    </div>
  )
}
