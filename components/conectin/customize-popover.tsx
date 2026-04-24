"use client"

/**
 * CustomizePopover
 *
 * Personalisation menu shared by folders + notes in the ConectIn
 * explorer. Keeps the UI dead simple:
 *
 *  - Section 1 — icon grid: click to pick a lucide icon.
 *  - Section 2 — color swatches: click to recolour the row + the
 *    corresponding node in the knowledge graph.
 *
 * We deliberately don't use a native `<select>` here — per the spec's
 * Obsidian-inspired brief, a compact popup driven by the Radix Popover
 * primitive matches the reference screenshots in the ticket.
 */

import { useId } from "react"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { CONECTIN_COLORS, type ConectInIconKey } from "@/types/pdf"
import { ICON_KEYS, resolveIcon } from "./conectin-shared"
import { cn } from "@/lib/utils"

interface CustomizePopoverProps {
  /** Trigger element — rendered as the popover anchor. */
  children: React.ReactNode
  currentIcon: ConectInIconKey
  currentColor: string
  onChangeIcon: (key: ConectInIconKey) => void
  onChangeColor: (hex: string) => void
  /** Optional content above the pickers (Rename field, delete action). */
  headerSlot?: React.ReactNode
  /** Optional footer (delete button). */
  footerSlot?: React.ReactNode
}

export function CustomizePopover({
  children,
  currentIcon,
  currentColor,
  onChangeIcon,
  onChangeColor,
  headerSlot,
  footerSlot,
}: CustomizePopoverProps) {
  const iconGridId = useId()
  const colorGridId = useId()

  return (
    <Popover>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent
        align="start"
        side="right"
        sideOffset={8}
        className={cn(
          "w-64 p-3 space-y-3",
          "bg-[#1b1b1b] border border-white/10",
          "text-white shadow-xl shadow-black/40"
        )}
      >
        {headerSlot ? <div className="space-y-1">{headerSlot}</div> : null}

        {/* Icon picker -------------------------------------------------- */}
        <div>
          <p
            id={iconGridId}
            className="text-[10px] uppercase tracking-[0.14em] text-white/40 mb-2"
          >
            Ícone
          </p>
          <div
            role="radiogroup"
            aria-labelledby={iconGridId}
            className="grid grid-cols-6 gap-1.5"
          >
            {ICON_KEYS.map((key) => {
              const Icon = resolveIcon(key)
              const active = key === currentIcon
              return (
                <button
                  key={key}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => onChangeIcon(key)}
                  className={cn(
                    "flex items-center justify-center w-8 h-8 rounded-md",
                    "transition-colors",
                    active
                      ? "bg-white/10 ring-1 ring-[#FF77B5]/60 text-white"
                      : "text-white/60 hover:text-white hover:bg-white/5"
                  )}
                  title={key}
                >
                  <Icon className="w-4 h-4" aria-hidden="true" />
                </button>
              )
            })}
          </div>
        </div>

        {/* Color picker ------------------------------------------------- */}
        <div>
          <p
            id={colorGridId}
            className="text-[10px] uppercase tracking-[0.14em] text-white/40 mb-2"
          >
            Cor
          </p>
          <div
            role="radiogroup"
            aria-labelledby={colorGridId}
            className="flex flex-wrap gap-1.5"
          >
            {CONECTIN_COLORS.map((c) => {
              const active =
                c.value.toLowerCase() === currentColor.toLowerCase()
              return (
                <button
                  key={c.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  aria-label={c.id}
                  onClick={() => onChangeColor(c.value)}
                  className={cn(
                    "w-6 h-6 rounded-full transition-transform",
                    "ring-1 ring-inset ring-white/10",
                    active && "ring-2 ring-white scale-110"
                  )}
                  style={{ backgroundColor: c.value }}
                />
              )
            })}
          </div>
        </div>

        {footerSlot ? (
          <div className="pt-2 border-t border-white/10">{footerSlot}</div>
        ) : null}
      </PopoverContent>
    </Popover>
  )
}
