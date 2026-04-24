"use client"

/**
 * CreateClubModal
 *
 * Phase-15 — form used by the current user to spin up a new Book Club.
 * Three inputs:
 *
 *  1. Name           — free-text.
 *  2. Cover image    — optional upload; reuses the shared crop primitives
 *                      (`useImageCrop` + react-easy-crop) so the aesthetic
 *                      matches the avatar / banner / bookmark flows.
 *  3. "Book of the month" — mock search over the user's PDF library;
 *                      selects an existing `PDFDocument` or defers to a
 *                      free-text fallback so a club can be created even
 *                      when no PDF matches.
 *
 * The component is purely presentational on state level; it delegates the
 * actual mutation to `onCreate`, returning the new id so the parent can
 * route to the freshly-created room.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import Cropper from "react-easy-crop"
import { Book, Search, Upload, X, ZoomIn, ZoomOut } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Slider } from "@/components/ui/slider"
import { cn } from "@/lib/utils"
import {
  useImageCrop,
  getCroppedImg,
  readFileAsDataURL,
  validateImageFile,
} from "@/hooks/use-image-crop"
import type { PDFDocument } from "@/types/pdf"

interface CreateClubModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /**
   * Searchable pool — the user's existing library. Filtered client-side
   * with a simple substring match; small N so we don't need anything
   * fancier.
   */
  pdfs: PDFDocument[]
  /**
   * Called on submit; returns the new club id so callers can route to
   * the freshly-created room.
   */
  onCreate: (input: {
    name: string
    coverUrl?: string
    coverColor?: string
    bookTitle: string
    bookId?: string
  }) => string
  /**
   * Called after `onCreate` resolves, with the new id. Lets the parent
   * imperatively open the room without bubbling a second state setter.
   */
  onCreated?: (id: string) => void
}

const FALLBACK_COVERS = [
  "#6840ff",
  "#3f6bff",
  "#22c55e",
  "#f59e0b",
  "#ef4444",
  "#14b8a6",
] as const

export function CreateClubModal({
  open,
  onOpenChange,
  pdfs,
  onCreate,
  onCreated,
}: CreateClubModalProps) {
  const [name, setName] = useState("")
  const [bookQuery, setBookQuery] = useState("")
  const [selectedBook, setSelectedBook] = useState<PDFDocument | null>(null)
  const [pendingCover, setPendingCover] = useState<string | null>(null)
  const [coverUrl, setCoverUrl] = useState<string | null>(null)
  const [coverColor, setCoverColor] = useState<string>(FALLBACK_COVERS[0])
  const [error, setError] = useState<string | null>(null)

  const crop = useImageCrop({ aspectRatio: 1 })

  const fileInputRef = useRef<HTMLInputElement | null>(null)

  /**
   * Reset every field when the modal closes so next open is fresh.
   *
   * NOTE: we deliberately depend on `crop.reset` (a stable useCallback
   * reference) rather than the whole `crop` object — `useImageCrop`
   * returns a fresh object literal on every render, and including the
   * object itself in the deps produces an infinite `setState` loop.
   */
  const cropReset = crop.reset
  useEffect(() => {
    if (!open) {
      setName("")
      setBookQuery("")
      setSelectedBook(null)
      setPendingCover(null)
      setCoverUrl(null)
      setCoverColor(FALLBACK_COVERS[0])
      setError(null)
      cropReset()
    }
  }, [open, cropReset])

  const filteredPdfs = useMemo(() => {
    const q = bookQuery.trim().toLowerCase()
    if (!q) return pdfs.slice(0, 5)
    return pdfs
      .filter((p) =>
        `${p.name} ${p.author ?? ""}`.toLowerCase().includes(q)
      )
      .slice(0, 6)
  }, [pdfs, bookQuery])

  const onPickFile = useCallback(
    async (file: File) => {
      if (!validateImageFile(file)) {
        setError("Please pick a JPG, PNG, WEBP or GIF image.")
        return
      }
      const dataUrl = await readFileAsDataURL(file)
      setPendingCover(dataUrl)
      setError(null)
      cropReset()
    },
    [cropReset]
  )

  const confirmCrop = useCallback(async () => {
    if (!pendingCover || !crop.croppedAreaPixels) return
    try {
      const cropped = await getCroppedImg(pendingCover, crop.croppedAreaPixels)
      setCoverUrl(cropped)
      setPendingCover(null)
    } catch {
      setError("Could not generate cover. Try another image.")
    }
  }, [pendingCover, crop.croppedAreaPixels])

  const handleSubmit = () => {
    if (!name.trim()) {
      setError("Give your club a name.")
      return
    }
    const bookTitle =
      selectedBook?.name?.trim() || bookQuery.trim() || "Book of the Month"
    const id = onCreate({
      name: name.trim(),
      coverUrl: coverUrl ?? undefined,
      coverColor: coverUrl ? undefined : coverColor,
      bookTitle,
      bookId: selectedBook?.id,
    })
    onOpenChange(false)
    onCreated?.(id)
  }

  /* -------------------------------- Render -------------------------------- */

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Create a Book Club</DialogTitle>
          <DialogDescription>
            Pick a book, invite friends, and read together.
          </DialogDescription>
        </DialogHeader>

        {/* Preview header — live, theme-aware */}
        <div
          className={cn(
            "relative rounded-xl overflow-hidden",
            "h-28 flex items-end p-4"
          )}
          style={
            coverUrl
              ? { backgroundImage: `url(${coverUrl})`, backgroundSize: "cover", backgroundPosition: "center" }
              : { background: coverColor }
          }
        >
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />
          <div className="relative text-white">
            <p className="text-[10px] uppercase tracking-[0.14em] opacity-80">
              Preview
            </p>
            <p className="text-lg font-medium text-balance">
              {name.trim() || "Your club's name"}
            </p>
          </div>
        </div>

        <div className="space-y-5 mt-4">
          {/* Name */}
          <div className="space-y-2">
            <Label htmlFor="club-name">Club name</Label>
            <input
              id="club-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Midnight Readers"
              className={cn(
                "w-full px-3 py-2 rounded-md",
                "bg-muted border border-border",
                "text-sm text-foreground placeholder:text-muted-foreground",
                "focus:outline-none focus:ring-2 focus:ring-[color:var(--sidebar-brand)]/60"
              )}
              maxLength={50}
            />
          </div>

          {/* Cover */}
          <div className="space-y-2">
            <Label>Cover image</Label>
            {pendingCover ? (
              <div className="space-y-3">
                <div className="relative h-48 rounded-xl overflow-hidden bg-black">
                  <Cropper
                    image={pendingCover}
                    crop={crop.crop}
                    zoom={crop.zoom}
                    aspect={1}
                    onCropChange={crop.setCrop}
                    onZoomChange={crop.setZoom}
                    onCropComplete={crop.onCropComplete}
                  />
                </div>
                <div className="flex items-center gap-2">
                  <ZoomOut className="w-4 h-4 text-muted-foreground" />
                  <Slider
                    min={1}
                    max={3}
                    step={0.01}
                    value={[crop.zoom]}
                    onValueChange={(v) => crop.setZoom(v[0])}
                    className="flex-1"
                  />
                  <ZoomIn className="w-4 h-4 text-muted-foreground" />
                </div>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => setPendingCover(null)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={confirmCrop}
                  >
                    Use this crop
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className={cn(
                    "inline-flex items-center gap-2 px-3 py-2 rounded-md",
                    "border border-dashed border-border text-sm text-muted-foreground",
                    "hover:border-[color:var(--sidebar-brand)]/60 hover:text-foreground",
                    "transition-colors"
                  )}
                >
                  <Upload className="w-4 h-4" />
                  {coverUrl ? "Replace image" : "Upload image"}
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    if (file) onPickFile(file)
                    e.target.value = ""
                  }}
                />
                {coverUrl && (
                  <button
                    type="button"
                    onClick={() => setCoverUrl(null)}
                    className="text-xs text-muted-foreground underline hover:text-foreground"
                  >
                    Remove
                  </button>
                )}
                {!coverUrl && (
                  <div className="flex items-center gap-1.5">
                    {FALLBACK_COVERS.map((c) => (
                      <button
                        type="button"
                        key={c}
                        onClick={() => setCoverColor(c)}
                        className={cn(
                          "w-6 h-6 rounded-full border-2",
                          coverColor === c
                            ? "border-foreground"
                            : "border-transparent"
                        )}
                        style={{ background: c }}
                        aria-label={`Use ${c} as cover color`}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Book of the month */}
          <div className="space-y-2">
            <Label>Book of the month</Label>
            <div
              className={cn(
                "flex items-center gap-2 px-3 py-2 rounded-md",
                "bg-muted border border-border"
              )}
            >
              <Search className="w-4 h-4 text-muted-foreground shrink-0" />
              <input
                value={bookQuery}
                onChange={(e) => {
                  setBookQuery(e.target.value)
                  setSelectedBook(null)
                }}
                placeholder="Search your library…"
                className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground outline-none"
              />
            </div>
            {filteredPdfs.length > 0 && !selectedBook && (
              <ul className="rounded-md border border-border divide-y divide-border bg-card overflow-hidden">
                {filteredPdfs.map((pdf) => (
                  <li key={pdf.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedBook(pdf)
                        setBookQuery(pdf.name)
                      }}
                      className={cn(
                        "w-full flex items-center gap-3 px-3 py-2 text-left",
                        "hover:bg-muted transition-colors"
                      )}
                    >
                      <span className="flex items-center justify-center w-8 h-8 rounded-md bg-muted shrink-0">
                        <Book className="w-4 h-4 text-muted-foreground" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm text-foreground truncate">
                          {pdf.name}
                        </span>
                        {pdf.author && (
                          <span className="block text-xs text-muted-foreground truncate">
                            {pdf.author}
                          </span>
                        )}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {selectedBook && (
              <p className="text-xs text-muted-foreground">
                Selected: <span className="text-foreground">{selectedBook.name}</span>{" "}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedBook(null)
                    setBookQuery("")
                  }}
                  className="underline hover:text-foreground ml-1"
                >
                  change
                </button>
              </p>
            )}
          </div>

          {error && (
            <p className="text-xs text-destructive-foreground bg-destructive/10 border border-destructive/40 rounded-md px-3 py-2">
              {error}
            </p>
          )}
        </div>

        <DialogFooter className="mt-2">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit}>
            Create club
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
