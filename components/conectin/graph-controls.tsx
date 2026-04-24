"use client"

/**
 * GraphControls (Phase-26)
 *
 * Floating UI layer that lives *on top* of `<KnowledgeGraph/>` and
 * exposes two affordances, faithful to the reference screenshots:
 *
 *  1. A cog icon (top-right) that reveals a Filters / Physics drawer.
 *     Inside it, the user can:
 *        · recolor each folder (a "grupo") and toggle its visibility;
 *        · drive four sliders that map 1:1 onto the force-simulation
 *          parameters (centripetal, repulsion, link strength, link
 *          distance). Every slider commits immediately — the graph
 *          reads these values each animation frame so the physics
 *          updates feel instant.
 *
 *  2. A magic-wand icon (below the cog) that triggers the Timelapse:
 *     the graph is reset to empty, then nodes are re-injected in
 *     chronological order at ~200 ms cadence, recreating the
 *     satisfying "vault growing over time" effect Obsidian ships
 *     natively.
 *
 * Design system:
 *
 *  - Dark base (#121212 / #1a1a1a with white/8–12 borders).
 *  - Text in Branco Champanhe (#F5F3F5) / white-75 mutes.
 *  - Active accents in Rosa Médio (#FF77B5).
 *  - Secondary accents in Rosa Suave (#FDA1CB).
 */

import { useId, useMemo, useRef, useState } from "react"
import {
  Eye,
  EyeOff,
  Settings,
  Sparkles,
  X,
  RotateCcw,
} from "lucide-react"
import { cn } from "@/lib/utils"
import type { ConectInFolder } from "@/types/pdf"
import { CONECTIN_COLORS } from "@/types/pdf"
import type { GraphPhysics } from "./knowledge-graph"
import { DEFAULT_PHYSICS } from "./knowledge-graph"

interface GraphControlsProps {
  folders: ConectInFolder[]
  /** Set of folder ids currently hidden from the graph. */
  hiddenFolderIds: Set<string>
  onToggleFolderHidden: (id: string) => void
  onUpdateFolderColor: (id: string, color: string) => void
  physics: GraphPhysics
  onUpdatePhysics: (next: GraphPhysics) => void
  /** Timelapse handler — parent owns the reveal state so ConectInView
   *  can also pause / stop when the tab changes. */
  onStartTimelapse: () => void
  isTimelapseRunning: boolean
  onStopTimelapse: () => void
}

export function GraphControls({
  folders,
  hiddenFolderIds,
  onToggleFolderHidden,
  onUpdateFolderColor,
  physics,
  onUpdatePhysics,
  onStartTimelapse,
  isTimelapseRunning,
  onStopTimelapse,
}: GraphControlsProps) {
  const [open, setOpen] = useState(false)
  // Which folder currently has its colour picker expanded. `null` means
  // every picker is collapsed. Clicking a swatch twice closes it.
  const [openColorFor, setOpenColorFor] = useState<string | null>(null)

  // Sort folders so visible ones sit on top — matches the reference.
  const sortedFolders = useMemo(
    () =>
      folders.slice().sort((a, b) => {
        const av = hiddenFolderIds.has(a.id) ? 1 : 0
        const bv = hiddenFolderIds.has(b.id) ? 1 : 0
        if (av !== bv) return av - bv
        return a.name.localeCompare(b.name, "pt-BR")
      }),
    [folders, hiddenFolderIds],
  )

  const handleReset = () => {
    onUpdatePhysics(DEFAULT_PHYSICS)
  }

  return (
    <>
      {/* ------------------------- Floating buttons ------------------------- */}
      <div className="pointer-events-none absolute top-4 right-4 z-30 flex flex-col gap-2">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label="Configurações do grafo"
          aria-expanded={open}
          className={cn(
            "pointer-events-auto grid place-items-center h-9 w-9 rounded-md",
            "bg-[#1a1a1a]/90 border border-white/10 backdrop-blur-sm",
            "text-[#F5F3F5]/80 hover:text-[#FF77B5] hover:border-[#FF77B5]/40",
            "transition-colors shadow-[0_6px_24px_rgba(0,0,0,0.35)]",
            open && "text-[#FF77B5] border-[#FF77B5]/60",
          )}
        >
          <Settings className="h-4 w-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() =>
            isTimelapseRunning ? onStopTimelapse() : onStartTimelapse()
          }
          aria-label={
            isTimelapseRunning ? "Parar timelapse" : "Iniciar timelapse"
          }
          className={cn(
            "pointer-events-auto grid place-items-center h-9 w-9 rounded-md",
            "bg-[#1a1a1a]/90 border border-white/10 backdrop-blur-sm",
            "text-[#F5F3F5]/80 hover:text-[#FF77B5] hover:border-[#FF77B5]/40",
            "transition-colors shadow-[0_6px_24px_rgba(0,0,0,0.35)]",
            isTimelapseRunning &&
              "text-[#FF77B5] border-[#FF77B5]/60 animate-pulse",
          )}
        >
          <Sparkles className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* ------------------------- Settings drawer -------------------------- */}
      {/* Backdrop: dismisses when clicked. Transparent so the graph stays
          visible while tweaking physics (critical UX — user must *see*
          the simulation react to the slider). */}
      {open && (
        <div
          className="absolute inset-0 z-20"
          onClick={() => {
            setOpen(false)
            setOpenColorFor(null)
          }}
          aria-hidden="true"
        />
      )}
      <aside
        aria-hidden={!open}
        className={cn(
          "absolute top-0 right-0 bottom-0 z-30 w-[320px] max-w-[88vw]",
          "bg-[#0f0f0f] border-l border-white/10",
          "flex flex-col",
          "transition-transform duration-200 ease-out",
          open ? "translate-x-0" : "translate-x-full pointer-events-none",
        )}
      >
        {/* Header */}
        <header className="flex items-center justify-between gap-2 px-4 py-3 border-b border-white/10">
          <h2 className="text-sm font-medium text-[#F5F3F5] tracking-tight">
            Filtros
          </h2>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleReset}
              aria-label="Restaurar padrão"
              className="grid place-items-center h-7 w-7 rounded text-white/60 hover:text-[#FF77B5] hover:bg-white/5 transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => {
                setOpen(false)
                setOpenColorFor(null)
              }}
              aria-label="Fechar painel"
              className="grid place-items-center h-7 w-7 rounded text-white/60 hover:text-[#FF77B5] hover:bg-white/5 transition-colors"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </header>

        {/* Scroll region */}
        <div className="flex-1 overflow-y-auto scrollbar-hide">
          {/* Grupos */}
          <Section title="Grupos">
            {sortedFolders.length === 0 ? (
              <p className="text-xs text-white/40 px-1 py-2">
                Nenhuma pasta criada ainda.
              </p>
            ) : (
              <ul className="flex flex-col gap-1.5">
                {sortedFolders.map((folder) => {
                  const hidden = hiddenFolderIds.has(folder.id)
                  const isPickerOpen = openColorFor === folder.id
                  return (
                    <li key={folder.id} className="flex flex-col">
                      <div
                        className={cn(
                          "flex items-center gap-2 px-2 py-1.5 rounded-md",
                          "bg-white/[0.03] border border-white/[0.08]",
                          hidden && "opacity-50",
                        )}
                      >
                        {/* Path pill */}
                        <span
                          className="flex-1 min-w-0 truncate text-[12px] text-white/85"
                          title={folder.name}
                        >
                          <span className="text-white/40">path:</span>
                          {folder.name}
                        </span>
                        {/* Colour swatch → toggles the inline picker */}
                        <button
                          type="button"
                          onClick={() =>
                            setOpenColorFor(isPickerOpen ? null : folder.id)
                          }
                          aria-label={`Cor de ${folder.name}`}
                          aria-expanded={isPickerOpen}
                          className={cn(
                            "h-4 w-4 rounded-full border border-white/20",
                            "transition-transform hover:scale-110",
                            isPickerOpen && "ring-2 ring-[#FF77B5]/60",
                          )}
                          style={{ backgroundColor: folder.color }}
                        />
                        {/* Visibility toggle */}
                        <button
                          type="button"
                          onClick={() => onToggleFolderHidden(folder.id)}
                          aria-label={hidden ? "Mostrar grupo" : "Ocultar grupo"}
                          aria-pressed={hidden}
                          className="grid place-items-center h-6 w-6 rounded text-white/50 hover:text-[#FF77B5] hover:bg-white/5 transition-colors"
                        >
                          {hidden ? (
                            <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                        </button>
                      </div>
                      {/* Inline colour picker */}
                      {isPickerOpen && (
                        <div
                          role="group"
                          aria-label={`Escolher cor para ${folder.name}`}
                          className="mt-1.5 grid grid-cols-10 gap-1 px-2 py-2 rounded-md bg-black/40 border border-white/10"
                        >
                          {CONECTIN_COLORS.map((c) => {
                            const selected = folder.color === c.value
                            return (
                              <button
                                key={c.id}
                                type="button"
                                onClick={() => {
                                  onUpdateFolderColor(folder.id, c.value)
                                  setOpenColorFor(null)
                                }}
                                aria-label={`Cor ${c.id}`}
                                aria-pressed={selected}
                                className={cn(
                                  "h-4 w-4 rounded-full border border-white/20 transition-transform hover:scale-110",
                                  selected && "ring-2 ring-[#FF77B5]/70",
                                )}
                                style={{ backgroundColor: c.value }}
                              />
                            )
                          })}
                        </div>
                      )}
                    </li>
                  )
                })}
              </ul>
            )}
          </Section>

          {/* Forças */}
          <Section title="Forças">
            <div className="flex flex-col gap-4">
              <Slider
                label="Força centrípeta"
                value={physics.centerStrength}
                min={0}
                max={0.02}
                step={0.0005}
                onChange={(v) =>
                  onUpdatePhysics({ ...physics, centerStrength: v })
                }
              />
              <Slider
                label="Força de repulsão"
                value={physics.repulsion}
                min={200}
                max={6000}
                step={50}
                onChange={(v) =>
                  onUpdatePhysics({ ...physics, repulsion: v })
                }
              />
              <Slider
                label="Força dos links"
                value={physics.linkStrength}
                min={0.001}
                max={0.1}
                step={0.001}
                onChange={(v) =>
                  onUpdatePhysics({ ...physics, linkStrength: v })
                }
              />
              <Slider
                label="Distância dos links"
                value={physics.linkDistance}
                min={30}
                max={320}
                step={2}
                onChange={(v) =>
                  onUpdatePhysics({ ...physics, linkDistance: v })
                }
              />
            </div>
          </Section>
        </div>
      </aside>
    </>
  )
}

/* -------------------------------------------------------------------------- */
/*                          Collapsible section block                          */
/* -------------------------------------------------------------------------- */

function Section({
  title,
  children,
  defaultOpen = true,
}: {
  title: string
  children: React.ReactNode
  defaultOpen?: boolean
}) {
  const [isOpen, setIsOpen] = useState(defaultOpen)
  return (
    <section className="px-4 py-3 border-b border-white/5">
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        aria-expanded={isOpen}
        className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.18em] text-white/55 hover:text-[#FF77B5] transition-colors mb-2"
      >
        <span
          aria-hidden="true"
          className={cn(
            "inline-block transition-transform",
            isOpen ? "rotate-90" : "rotate-0",
          )}
        >
          ›
        </span>
        {title}
      </button>
      {isOpen && <div className="mt-1">{children}</div>}
    </section>
  )
}

/* -------------------------------------------------------------------------- */
/*                         Native range slider (design system)                 */
/* -------------------------------------------------------------------------- */

function Slider({
  label,
  value,
  min,
  max,
  step,
  onChange,
}: {
  label: string
  value: number
  min: number
  max: number
  step: number
  onChange: (v: number) => void
}) {
  const id = useId()
  // Percentage fill for the track gradient — gives the native input a
  // branded "filled-rose" look without pulling in a slider primitive.
  const pct = useMemo(() => {
    const range = max - min
    if (range <= 0) return 0
    return Math.max(0, Math.min(100, ((value - min) / range) * 100))
  }, [value, min, max])
  const trackStyle = {
    background: `linear-gradient(90deg, #FF77B5 0%, #FDA1CB ${pct}%, rgba(255,255,255,0.08) ${pct}%, rgba(255,255,255,0.08) 100%)`,
  }
  const inputRef = useRef<HTMLInputElement | null>(null)

  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={id}
        className="text-[12px] text-white/80 tracking-tight"
      >
        {label}
      </label>
      <input
        id={id}
        ref={inputRef}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        style={trackStyle}
        className={cn(
          "conectin-range w-full h-1.5 rounded-full appearance-none cursor-pointer",
          "focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF77B5]/60",
        )}
      />
      {/*
        Thumb styles (::-webkit-slider-thumb / ::-moz-range-thumb) cannot
        be set from inline React `style` — they live in globals.css under
        the `.conectin-range` selector block.
      */}
    </div>
  )
}
