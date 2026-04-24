"use client"

import dynamic from "next/dynamic"
import { ArrowLeft, Loader2, Pencil } from "lucide-react"
import { cn } from "@/lib/utils"
import "@excalidraw/excalidraw/index.css"

/*
 * Excalidraw ships with direct DOM + window dependencies, so it must only
 * load in the browser. `next/dynamic` with `ssr: false` gives us a clean
 * client-only boundary while keeping the page fully server-rendered up
 * until this point.
 *
 * We fall back to a soft skeleton while the library downloads — the
 * actual Excalidraw bundle is ~1MB so the first paint should remain
 * non-blocking for the rest of the app.
 */
const Excalidraw = dynamic(
  async () => {
    const mod = await import("@excalidraw/excalidraw")
    return mod.Excalidraw
  },
  {
    ssr: false,
    loading: () => (
      <div className="flex-1 flex items-center justify-center text-muted-foreground gap-2">
        <Loader2 className="w-4 h-4 animate-spin" />
        <span className="text-sm">Carregando whiteboard…</span>
      </div>
    ),
  }
)

interface StudyWhiteboardProps {
  onBack: () => void
  isDarkMode: boolean
}

/**
 * StudyWhiteboard
 *
 * Full-screen canvas powered by @excalidraw/excalidraw. The library's own
 * toolbar already exposes every required tool — Selection, Rectangle,
 * Diamond, Ellipse, Arrow, Line, Free-draw, Text, Image, Eraser — each
 * with a native browser tooltip announcing the tool name (and its keyboard
 * shortcut), so we don't need to re-implement them manually.
 *
 * Theme:
 *  - `theme` flips between "light" / "dark" from the SPA's global
 *    dark-mode flag.
 *  - The surrounding chrome uses our own tokens so the canvas blends
 *    into the app aesthetic in both modes.
 */
export function StudyWhiteboard({ onBack, isDarkMode }: StudyWhiteboardProps) {
  return (
    <div className="flex flex-col h-[calc(100vh-2rem)] my-4 mr-4">
      {/* Top bar — back button + title */}
      <header
        className={cn(
          "flex items-center justify-between px-4 py-3",
          "bg-card border border-border rounded-t-2xl border-b-0"
        )}
      >
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className={cn(
              "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full",
              "text-xs font-medium text-muted-foreground",
              "bg-muted hover:bg-sidebar-hover hover:text-foreground transition-colors"
            )}
            aria-label="Voltar para a home"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            Voltar
          </button>
          <div className="flex items-center gap-2">
            <Pencil className="w-4 h-4 text-[var(--sidebar-brand)]" />
            <h1 className="text-base font-medium">Whiteboard de Estudos</h1>
          </div>
        </div>
        <p className="hidden md:block text-xs text-muted-foreground">
          Fluxogramas · Mapas mentais · Resumos visuais
        </p>
      </header>

      {/* Canvas body */}
      <div
        className={cn(
          "flex-1 min-h-0 overflow-hidden",
          "border border-border rounded-b-2xl",
          // Excalidraw is its own visual surface — give it a contrasting
          // background for "light-inside-dark" readability.
          isDarkMode ? "bg-[#121212]" : "bg-white"
        )}
      >
        <Excalidraw
          theme={isDarkMode ? "dark" : "light"}
          initialData={{
            appState: {
              viewBackgroundColor: isDarkMode ? "#121212" : "#ffffff",
              currentItemStrokeColor: isDarkMode ? "#e5e5e5" : "#1e1e1e",
            },
          }}
          UIOptions={{
            canvasActions: {
              loadScene: true,
              saveToActiveFile: true,
              export: { saveFileToDisk: true },
              toggleTheme: true,
              changeViewBackgroundColor: true,
              clearCanvas: true,
            },
          }}
        />
      </div>
    </div>
  )
}
