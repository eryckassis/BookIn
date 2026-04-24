"use client"

/**
 * KnowledgeGraph
 *
 * Canvas-based force-directed graph that visualises the ConectIn vault
 * exactly the way Obsidian does: one node per note, a soft white edge
 * for every `[[Wiki Link]]` parsed out of the markdown.
 *
 * Why hand-rolled instead of `react-force-graph-2d`?
 *
 *  1. Zero new dependencies — the reference screenshots show a very
 *     simple simulation (centering + repulsion + link springs) which
 *     we can implement in ~100 lines of physics.
 *  2. Deterministic behaviour inside Vercel Sandbox — the popular
 *     graph libs pull in WebGL / three.js which regularly trip up the
 *     preview iframe's asset pipeline.
 *  3. Pixel-perfect dark aesthetic — we own the canvas paint loop so
 *     the colour work (per-node user hue, resolved vs. dangling
 *     link styling, cursor hover accent) matches our design system.
 *
 * Physics (Phase-26: now fully controllable via props):
 *
 *  - `repulsion` between every pair (Barnes-Hut is overkill at
 *    N ≤ 200; a quadratic pass runs at 60fps up to ~300 nodes).
 *  - Hooke-style springs along every edge, relaxed toward
 *    `linkDistance`.
 *  - `centerStrength` centering pull so the cloud doesn't drift.
 *  - Velocity damping (`FRICTION`) so the cloud settles.
 *
 * Interactions:
 *
 *  - drag a node to pin it (pin releases on pointerup).
 *  - double-click a node → `onOpenNote(id)` (routes to the editor).
 *  - cursor proximity highlights the nearest node in accent rose.
 */

import { useEffect, useMemo, useRef } from "react"
import type { ConectInNote } from "@/types/pdf"
import { extractOutlinks } from "./conectin-shared"

export interface GraphPhysics {
  /** Pull toward the canvas centre — keeps the cloud from drifting. */
  centerStrength: number
  /** Mutual repulsion constant. Higher → nodes spread farther apart. */
  repulsion: number
  /** Spring stiffness along each edge. */
  linkStrength: number
  /** Target resting length of each edge. */
  linkDistance: number
}

export const DEFAULT_PHYSICS: GraphPhysics = {
  centerStrength: 0.0045,
  repulsion: 1800,
  linkStrength: 0.02,
  linkDistance: 120,
}

interface KnowledgeGraphProps {
  notes: ConectInNote[]
  /** Which note is currently open — drawn with a thicker ring. */
  activeNoteId: string | null
  /** Resolver: wiki-link name → note id. Ensures dangling links render too. */
  resolveByName: (name: string) => ConectInNote | null
  /** Called on double-click; route to the markdown editor. */
  onOpenNote: (id: string) => void
  /** Called when the user dbl-clicks empty canvas. Used as "open graph settings" hook. */
  onEmptyDoubleClick?: () => void
  /** Physics params (Phase-26 — piped in from GraphControls). */
  physics?: GraphPhysics
}

interface Node {
  id: string
  name: string
  color: string
  x: number
  y: number
  vx: number
  vy: number
  fx: number | null
  fy: number | null
  radius: number
}

interface Edge {
  source: string
  target: string
  resolved: boolean
}

const FRICTION = 0.86
const HOVER_PROXIMITY = 28

export function KnowledgeGraph({
  notes,
  activeNoteId,
  resolveByName,
  onOpenNote,
  onEmptyDoubleClick,
  physics = DEFAULT_PHYSICS,
}: KnowledgeGraphProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  // Keep the physics mutable refs outside React's VDOM so the animation
  // loop can mutate position/velocity without scheduling renders.
  const nodesRef = useRef<Node[]>([])
  const edgesRef = useRef<Edge[]>([])
  // Physics params live in a ref so the RAF loop sees fresh values
  // without us having to restart it on every slider tick.
  const physicsRef = useRef<GraphPhysics>(physics)
  useEffect(() => {
    physicsRef.current = physics
  }, [physics])

  const pointerRef = useRef<{ x: number; y: number; down: boolean }>({
    x: -9999,
    y: -9999,
    down: false,
  })
  const draggingRef = useRef<string | null>(null)
  const hoveredIdRef = useRef<string | null>(null)
  const sizeRef = useRef<{ width: number; height: number; dpr: number }>({
    width: 0,
    height: 0,
    dpr: 1,
  })

  // Rebuild nodes + edges whenever the vault mutates. We preserve the
  // *positions* of pre-existing nodes so the graph doesn't visibly
  // "re-shuffle" on every keystroke in the editor.
  const { seedNodes, seedEdges } = useMemo(() => {
    const byId = new Map<string, Node>()
    for (const n of notes) {
      byId.set(n.id, {
        id: n.id,
        name: n.name,
        color: n.color,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        fx: null,
        fy: null,
        radius: 6,
      })
    }
    const edges: Edge[] = []
    for (const n of notes) {
      const outs = extractOutlinks(n.content)
      for (const target of outs) {
        const resolved = resolveByName(target)
        if (resolved) {
          edges.push({
            source: n.id,
            target: resolved.id,
            resolved: true,
          })
        }
      }
    }
    return { seedNodes: Array.from(byId.values()), seedEdges: edges }
  }, [notes, resolveByName])

  // Seed node positions on first mount + preserve existing positions on
  // subsequent vault mutations.
  useEffect(() => {
    const { width, height } = sizeRef.current
    const w = width || 800
    const h = height || 600
    const prev = new Map(nodesRef.current.map((n) => [n.id, n]))
    const next: Node[] = seedNodes.map((n) => {
      const existing = prev.get(n.id)
      if (existing) {
        return {
          ...n,
          x: existing.x,
          y: existing.y,
          vx: existing.vx,
          vy: existing.vy,
          fx: existing.fx,
          fy: existing.fy,
        }
      }
      // New node → place on a small ring around the centre so the
      // simulation can push it out cleanly.
      const angle = Math.random() * Math.PI * 2
      const radius = Math.min(w, h) * 0.18 + Math.random() * 40
      return {
        ...n,
        x: w / 2 + Math.cos(angle) * radius,
        y: h / 2 + Math.sin(angle) * radius,
      }
    })
    nodesRef.current = next
    edgesRef.current = seedEdges
  }, [seedNodes, seedEdges])

  // Resize observer + DPR-aware canvas sizing.
  useEffect(() => {
    const container = containerRef.current
    const canvas = canvasRef.current
    if (!container || !canvas) return

    const resize = () => {
      const rect = container.getBoundingClientRect()
      const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1))
      sizeRef.current = { width: rect.width, height: rect.height, dpr }
      canvas.width = Math.max(1, Math.floor(rect.width * dpr))
      canvas.height = Math.max(1, Math.floor(rect.height * dpr))
      canvas.style.width = `${rect.width}px`
      canvas.style.height = `${rect.height}px`
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(container)
    return () => ro.disconnect()
  }, [])

  // Animation loop + interactions. Installed once; reads from refs so
  // prop changes don't restart the loop.
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    let raf = 0

    const step = () => {
      const { width, height, dpr } = sizeRef.current
      const nodes = nodesRef.current
      const edges = edgesRef.current
      const {
        centerStrength,
        repulsion,
        linkStrength,
        linkDistance,
      } = physicsRef.current

      // ---- Physics -----------------------------------------------------
      // Centering
      for (const n of nodes) {
        if (n.fx !== null && n.fy !== null) continue
        const dx = width / 2 - n.x
        const dy = height / 2 - n.y
        n.vx += dx * centerStrength
        n.vy += dy * centerStrength
      }
      // Repulsion (O(n^2))
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i]
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j]
          let dx = a.x - b.x
          let dy = a.y - b.y
          let distSq = dx * dx + dy * dy
          if (distSq < 1) {
            dx = (Math.random() - 0.5) * 1
            dy = (Math.random() - 0.5) * 1
            distSq = dx * dx + dy * dy + 1
          }
          const force = repulsion / distSq
          const dist = Math.sqrt(distSq)
          const fx = (dx / dist) * force
          const fy = (dy / dist) * force
          if (a.fx === null) {
            a.vx += fx
            a.vy += fy
          }
          if (b.fx === null) {
            b.vx -= fx
            b.vy -= fy
          }
        }
      }
      // Link springs
      const byId = new Map(nodes.map((n) => [n.id, n]))
      for (const e of edges) {
        const a = byId.get(e.source)
        const b = byId.get(e.target)
        if (!a || !b) continue
        const dx = b.x - a.x
        const dy = b.y - a.y
        const dist = Math.sqrt(dx * dx + dy * dy) || 1
        const diff = dist - linkDistance
        const fx = (dx / dist) * diff * linkStrength
        const fy = (dy / dist) * diff * linkStrength
        if (a.fx === null) {
          a.vx += fx
          a.vy += fy
        }
        if (b.fx === null) {
          b.vx -= fx
          b.vy -= fy
        }
      }
      // Integrate + friction + boundaries
      for (const n of nodes) {
        if (n.fx !== null && n.fy !== null) {
          n.x = n.fx
          n.y = n.fy
          n.vx = 0
          n.vy = 0
          continue
        }
        n.vx *= FRICTION
        n.vy *= FRICTION
        n.x += n.vx
        n.y += n.vy
        const pad = 16
        if (n.x < pad) {
          n.x = pad
          n.vx *= -0.4
        } else if (n.x > width - pad) {
          n.x = width - pad
          n.vx *= -0.4
        }
        if (n.y < pad) {
          n.y = pad
          n.vy *= -0.4
        } else if (n.y > height - pad) {
          n.y = height - pad
          n.vy *= -0.4
        }
      }

      // ---- Hover detection --------------------------------------------
      const pointer = pointerRef.current
      let hovered: string | null = null
      let minDist = HOVER_PROXIMITY
      for (const n of nodes) {
        const dx = n.x - pointer.x
        const dy = n.y - pointer.y
        const d = Math.sqrt(dx * dx + dy * dy)
        if (d < minDist) {
          minDist = d
          hovered = n.id
        }
      }
      hoveredIdRef.current = hovered

      // ---- Paint -------------------------------------------------------
      ctx.save()
      ctx.scale(dpr, dpr)
      ctx.clearRect(0, 0, width, height)

      // Edges first so nodes paint on top.
      ctx.lineWidth = 1
      for (const e of edges) {
        const a = byId.get(e.source)
        const b = byId.get(e.target)
        if (!a || !b) continue
        const isHot =
          hovered === a.id ||
          hovered === b.id ||
          a.id === activeNoteId ||
          b.id === activeNoteId
        ctx.strokeStyle = isHot
          ? "rgba(255, 119, 181, 0.55)"
          : "rgba(255, 255, 255, 0.12)"
        ctx.beginPath()
        ctx.moveTo(a.x, a.y)
        ctx.lineTo(b.x, b.y)
        ctx.stroke()
      }

      // Nodes
      for (const n of nodes) {
        const isHovered = hovered === n.id
        const isActive = n.id === activeNoteId
        const r = isActive ? 9 : isHovered ? 8 : n.radius
        ctx.beginPath()
        ctx.arc(n.x, n.y, r, 0, Math.PI * 2)
        ctx.fillStyle = n.color
        ctx.fill()
        if (isActive) {
          ctx.beginPath()
          ctx.arc(n.x, n.y, r + 4, 0, Math.PI * 2)
          ctx.strokeStyle = "rgba(255, 119, 181, 0.9)"
          ctx.lineWidth = 1.5
          ctx.stroke()
        } else if (isHovered) {
          ctx.beginPath()
          ctx.arc(n.x, n.y, r + 3, 0, Math.PI * 2)
          ctx.strokeStyle = "rgba(253, 161, 203, 0.7)"
          ctx.lineWidth = 1
          ctx.stroke()
        }
      }

      // Hover label
      if (hovered) {
        const n = byId.get(hovered)
        if (n) {
          ctx.font =
            '500 11px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'
          const text = n.name
          const padX = 6
          const padY = 3
          const metrics = ctx.measureText(text)
          const w = metrics.width + padX * 2
          const h = 16 + padY * 2
          let bx = n.x + 12
          let by = n.y - h - 8
          if (bx + w > width) bx = n.x - 12 - w
          if (by < 0) by = n.y + 12
          ctx.fillStyle = "rgba(18, 18, 18, 0.94)"
          ctx.strokeStyle = "rgba(255, 255, 255, 0.14)"
          ctx.lineWidth = 1
          ctx.beginPath()
          ctx.roundRect?.(bx, by, w, h, 6)
          if (!ctx.roundRect) {
            ctx.rect(bx, by, w, h)
          }
          ctx.fill()
          ctx.stroke()
          ctx.fillStyle = "rgba(255,255,255,0.92)"
          ctx.textBaseline = "middle"
          ctx.fillText(text, bx + padX, by + h / 2)
        }
      }

      ctx.restore()
      raf = requestAnimationFrame(step)
    }

    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [activeNoteId])

  // Pointer handling. We intentionally attach to the container (not the
  // canvas) so the React event system gives us pointer capture.
  const handlePointerDown = (e: React.PointerEvent) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    pointerRef.current = { x, y, down: true }
    // Find closest node within grab radius
    let picked: Node | null = null
    let minDist = 18
    for (const n of nodesRef.current) {
      const d = Math.hypot(n.x - x, n.y - y)
      if (d < minDist) {
        minDist = d
        picked = n
      }
    }
    if (picked) {
      picked.fx = picked.x
      picked.fy = picked.y
      draggingRef.current = picked.id
      ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    }
  }

  const handlePointerMove = (e: React.PointerEvent) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    pointerRef.current = { ...pointerRef.current, x, y }
    const draggingId = draggingRef.current
    if (draggingId) {
      const dragging = nodesRef.current.find((n) => n.id === draggingId)
      if (dragging) {
        dragging.fx = x
        dragging.fy = y
      }
    }
  }

  const handlePointerUp = (e: React.PointerEvent) => {
    pointerRef.current = { ...pointerRef.current, down: false }
    const draggingId = draggingRef.current
    if (draggingId) {
      const dragging = nodesRef.current.find((n) => n.id === draggingId)
      if (dragging) {
        dragging.fx = null
        dragging.fy = null
      }
      draggingRef.current = null
      try {
        ;(e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId)
      } catch {
        // no-op: capture might have been released already
      }
    }
  }

  const handlePointerLeave = () => {
    pointerRef.current = { ...pointerRef.current, x: -9999, y: -9999 }
  }

  const handleDoubleClick = (e: React.MouseEvent) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    let picked: Node | null = null
    let minDist = 18
    for (const n of nodesRef.current) {
      const d = Math.hypot(n.x - x, n.y - y)
      if (d < minDist) {
        minDist = d
        picked = n
      }
    }
    if (picked) {
      onOpenNote(picked.id)
    } else if (onEmptyDoubleClick) {
      onEmptyDoubleClick()
    }
  }

  return (
    <div
      ref={containerRef}
      className="relative flex-1 w-full h-full bg-[#0f0f0f]"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerLeave}
      onDoubleClick={handleDoubleClick}
      role="img"
      aria-label="Grafo de conhecimento"
    >
      <canvas
        ref={canvasRef}
        className="block w-full h-full cursor-grab active:cursor-grabbing"
      />
      {notes.length === 0 ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 pointer-events-none">
          <p className="text-white/50 text-sm">Nenhuma nota no vault.</p>
          <p className="text-white/30 text-xs text-balance max-w-xs text-center">
            Crie notas e use <code className="text-[#FF77B5]">[[Wiki Links]]</code> para
            ver as conexões aparecerem aqui.
          </p>
        </div>
      ) : (
        <div className="pointer-events-none absolute top-3 left-3 text-[11px] uppercase tracking-[0.14em] text-white/35">
          {notes.length} nota{notes.length === 1 ? "" : "s"} ·{" "}
          {edgesRef.current.length} conexão
          {edgesRef.current.length === 1 ? "" : "s"}
        </div>
      )}
    </div>
  )
}
