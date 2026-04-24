"use client"

import { useState, useCallback, useRef } from "react"
import Cropper from "react-easy-crop"
import { Upload, X, ZoomIn, ZoomOut, RotateCcw, Trash2 } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Slider } from "@/components/ui/slider"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { cn } from "@/lib/utils"
import {
  useImageCrop,
  getCroppedImg,
  resizeImageTo1080p,
  validateImageFile,
} from "@/hooks/use-image-crop"
import { GENRE_DEFINITIONS, type GenreId, type PDFDocument } from "@/types/pdf"

interface EditCardModalProps {
  document: PDFDocument | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onSave: (
    id: string,
    updates: {
      name?: string
      author?: string
      genre?: GenreId
      thumbnail?: string
    }
  ) => void
  onDelete?: (id: string) => void
}

/**
 * EditCardModal
 * 
 * Modal component for editing a card's title and cover image.
 * Uses react-easy-crop for image cropping with a 4:3 aspect ratio
 * matching the card thumbnail dimensions.
 * 
 * Features:
 * - Title editing with real-time preview
 * - Image drop zone for new cover uploads
 * - Interactive crop with zoom controls
 * - Automatic 1080p resize constraint
 */
export function EditCardModal({
  document,
  open,
  onOpenChange,
  onSave,
  onDelete,
}: EditCardModalProps) {
  const [title, setTitle] = useState(document?.name || "")
  // Phase-7: editable metadata fields. Stored as strings so the controlled
  // inputs stay predictable; genre is coerced back to a GenreId on save.
  const [author, setAuthor] = useState(document?.author || "")
  const [genre, setGenre] = useState<string>(document?.genre ?? "")
  const [imageSrc, setImageSrc] = useState<string | null>(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // Two-step destructive flow: first click arms the button, second click
  // commits the deletion. Keeps UX simple without introducing a second modal.
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const {
    crop,
    zoom,
    croppedAreaPixels,
    setCrop,
    setZoom,
    onCropComplete,
    reset: resetCrop,
  } = useImageCrop({ aspectRatio: 4 / 3 })

  // Reset state when document changes
  const handleOpenChange = useCallback(
    (isOpen: boolean) => {
      if (isOpen && document) {
        setTitle(document.name)
        setAuthor(document.author ?? "")
        setGenre(document.genre ?? "")
        setImageSrc(null)
        setError(null)
        resetCrop()
      }
      // Always drop the armed-delete state when the modal toggles so the
      // confirm flow never leaks between sessions.
      setConfirmingDelete(false)
      onOpenChange(isOpen)
    },
    [document, onOpenChange, resetCrop]
  )

  const handleDeleteClick = useCallback(() => {
    if (!document || !onDelete) return
    if (!confirmingDelete) {
      setConfirmingDelete(true)
      return
    }
    onDelete(document.id)
    setConfirmingDelete(false)
    onOpenChange(false)
  }, [document, onDelete, confirmingDelete, onOpenChange])

  // Handle file selection/drop
  const handleFileSelect = useCallback(
    async (file: File) => {
      setError(null)

      if (!validateImageFile(file)) {
        setError("Please select a valid image file (JPEG, PNG, WebP, or GIF)")
        return
      }

      try {
        setIsProcessing(true)
        const resizedImage = await resizeImageTo1080p(file)
        setImageSrc(resizedImage)
        resetCrop()
      } catch (err) {
        setError("Failed to process image. Please try again.")
        console.error(err)
      } finally {
        setIsProcessing(false)
      }
    },
    [resetCrop]
  )

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      const file = e.dataTransfer.files[0]
      if (file) handleFileSelect(file)
    },
    [handleFileSelect]
  )

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) handleFileSelect(file)
  }

  const handleRemoveImage = useCallback(() => {
    setImageSrc(null)
    resetCrop()
    if (fileInputRef.current) {
      fileInputRef.current.value = ""
    }
  }, [resetCrop])

  const handleSave = useCallback(async () => {
    if (!document) return

    setIsProcessing(true)
    setError(null)

    try {
      let newThumbnail: string | undefined

      // Process cropped image if one was selected
      if (imageSrc && croppedAreaPixels) {
        newThumbnail = await getCroppedImg(imageSrc, croppedAreaPixels)
      }

      // Only forward a genre if the current value matches one of the known
      // genre ids — guards against stale data coming from the dropdown.
      const isValidGenre = GENRE_DEFINITIONS.some((g) => g.id === genre)

      onSave(document.id, {
        name: title.trim() || document.name,
        author: author.trim() || undefined,
        genre: isValidGenre ? (genre as GenreId) : undefined,
        thumbnail: newThumbnail,
      })

      handleOpenChange(false)
    } catch (err) {
      setError("Failed to save changes. Please try again.")
      console.error(err)
    } finally {
      setIsProcessing(false)
    }
  }, [
    document,
    title,
    author,
    genre,
    imageSrc,
    croppedAreaPixels,
    onSave,
    handleOpenChange,
  ])

  if (!document) return null

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Edit Card</DialogTitle>
          <DialogDescription>
            Update the title and cover image for this card.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-6 py-4">
          {/* Title Input */}
          <div className="flex flex-col gap-2">
            <Label htmlFor="card-title">Title</Label>
            <Input
              id="card-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Enter title..."
              className="w-full"
            />
          </div>

          {/* Author + Genre row — stacks on mobile, two-col on sm+ */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="card-author">Author</Label>
              <Input
                id="card-author"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="Author name"
              />
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="card-genre">Genre</Label>
              <Select
                value={genre || undefined}
                onValueChange={(value) => setGenre(value)}
              >
                <SelectTrigger id="card-genre">
                  <SelectValue placeholder="Select genre" />
                </SelectTrigger>
                <SelectContent>
                  {GENRE_DEFINITIONS.map((g) => (
                    <SelectItem key={g.id} value={g.id}>
                      {g.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Cover Image Section */}
          <div className="flex flex-col gap-2">
            <Label>Cover Image</Label>

            {/* Crop Area or Drop Zone */}
            {imageSrc ? (
              <div className="flex flex-col gap-3">
                {/* Cropper Container */}
                <div className="relative w-full aspect-[4/3] rounded-lg overflow-hidden bg-muted">
                  <Cropper
                    image={imageSrc}
                    crop={crop}
                    zoom={zoom}
                    aspect={4 / 3}
                    onCropChange={setCrop}
                    onZoomChange={setZoom}
                    onCropComplete={onCropComplete}
                    classes={{
                      containerClassName: "rounded-lg",
                    }}
                  />
                </div>

                {/* Zoom Controls */}
                <div className="flex items-center gap-3 px-1">
                  <ZoomOut className="w-4 h-4 text-muted-foreground shrink-0" />
                  <Slider
                    value={[zoom]}
                    min={1}
                    max={3}
                    step={0.1}
                    onValueChange={([val]) => setZoom(val)}
                    className="flex-1"
                  />
                  <ZoomIn className="w-4 h-4 text-muted-foreground shrink-0" />
                </div>

                {/* Image Actions */}
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={resetCrop}
                    className="gap-1.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleRemoveImage}
                    className="gap-1.5 text-destructive hover:text-destructive"
                  >
                    <X className="w-3.5 h-3.5" />
                    Remove
                  </Button>
                </div>
              </div>
            ) : (
              <div
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                onClick={() => fileInputRef.current?.click()}
                className={cn(
                  "relative flex flex-col items-center justify-center gap-3",
                  "w-full aspect-[4/3] rounded-lg",
                  "border-2 border-dashed border-border",
                  "bg-muted/50 hover:bg-muted/80",
                  "cursor-pointer transition-colors",
                  isProcessing && "opacity-50 pointer-events-none"
                )}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={handleInputChange}
                  className="sr-only"
                />
                <div className="p-3 rounded-full bg-background">
                  <Upload className="w-6 h-6 text-muted-foreground" />
                </div>
                <div className="text-center px-4">
                  <p className="text-sm font-medium text-foreground">
                    {isProcessing ? "Processing..." : "Upload Cover Image"}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Drop an image here or click to browse
                  </p>
                </div>

                {/* Current thumbnail preview */}
                {document.thumbnail && (
                  <div className="absolute inset-0 rounded-lg overflow-hidden opacity-20 pointer-events-none">
                    <img
                      src={document.thumbnail}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Error Message */}
          {error && (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          )}
        </div>

        <DialogFooter className="flex-row items-center justify-between sm:justify-between gap-2">
          {/* Delete is on the far left, visually separated from Cancel/Save.
              First click arms it (red fill + "Confirm delete?" label),
              second click commits. Pointer-leave cancels the armed state. */}
          {onDelete ? (
            <Button
              type="button"
              variant={confirmingDelete ? "destructive" : "outline"}
              size="sm"
              onClick={handleDeleteClick}
              onMouseLeave={() => setConfirmingDelete(false)}
              disabled={isProcessing}
              className={cn(
                "gap-1.5",
                !confirmingDelete &&
                  "text-destructive hover:text-destructive hover:bg-destructive/10 border-destructive/30"
              )}
            >
              <Trash2 className="w-3.5 h-3.5" />
              {confirmingDelete ? "Confirm delete?" : "Delete"}
            </Button>
          ) : (
            <span />
          )}

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={isProcessing}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleSave}
              disabled={isProcessing}
            >
              {isProcessing ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
