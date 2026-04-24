"use client"

/**
 * BookmarkImageModal
 *
 * Personalisation modal for the PDF viewer's bookmark button. The user can
 * upload a photo or a GIF and either crop it (for static images) or ship
 * it through as-is (for GIFs, where the canvas pipeline would flatten the
 * animation to a single frame).
 *
 * Reuses the shared crop primitives from `use-image-crop` (DRY) — same
 * building blocks already used by the avatar / banner / coffee-image
 * flows. The only difference is the output is fed into `useBookmark`
 * rather than the profile store.
 */

import { useCallback, useEffect, useRef, useState } from "react"
import Cropper from "react-easy-crop"
import { Upload, X, ZoomIn, ZoomOut, RotateCcw, Film, Trash2 } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Slider } from "@/components/ui/slider"
import { cn } from "@/lib/utils"
import {
  useImageCrop,
  getCroppedImg,
  resizeImageTo1080p,
  validateImageFile,
  isAnimatedFormat,
  readFileAsDataURL,
  MAX_ANIMATED_FILE_BYTES,
} from "@/hooks/use-image-crop"

type PendingBookmarkImage = {
  src: string
  isAnimated: boolean
}

interface BookmarkImageModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Current bookmark icon so the user can see what's being replaced. */
  currentIcon?: string
  /** Called with the new data URL (cropped PNG or raw GIF). */
  onSave: (iconUrl: string) => void
  /** Optional: clear the custom icon entirely. */
  onRemove?: () => void
}

export function BookmarkImageModal({
  open,
  onOpenChange,
  currentIcon,
  onSave,
  onRemove,
}: BookmarkImageModalProps) {
  const [pending, setPending] = useState<PendingBookmarkImage | null>(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  // Circular 1:1 crop — matches the button's circular footprint.
  const crop = useImageCrop({ aspectRatio: 1 })

  // Fresh state every time the modal is re-opened, otherwise the user
  // would see last session's half-cropped image on the next open.
  useEffect(() => {
    if (open) {
      setPending(null)
      setError(null)
      crop.reset()
      if (fileInputRef.current) fileInputRef.current.value = ""
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  const handleFileSelect = useCallback(
    async (file: File) => {
      setError(null)

      if (!validateImageFile(file)) {
        setError("Please select a JPEG, PNG, WebP, or GIF image.")
        return
      }

      try {
        setIsProcessing(true)

        if (isAnimatedFormat(file)) {
          if (file.size > MAX_ANIMATED_FILE_BYTES) {
            setError("Animated GIFs must be 8 MB or smaller.")
            return
          }
          // GIFs bypass the canvas pipeline entirely — canvas.drawImage
          // would collapse the animation to its first frame.
          const src = await readFileAsDataURL(file)
          setPending({ src, isAnimated: true })
          crop.reset()
          return
        }

        const src = await resizeImageTo1080p(file)
        setPending({ src, isAnimated: false })
        crop.reset()
      } catch (err) {
        console.error(err)
        setError("Failed to process image. Please try again.")
      } finally {
        setIsProcessing(false)
      }
    },
    [crop]
  )

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    const file = e.dataTransfer.files[0]
    if (file) handleFileSelect(file)
  }
  const handleDragOver = (e: React.DragEvent) => e.preventDefault()
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) handleFileSelect(file)
  }

  const handleDropPending = useCallback(() => {
    setPending(null)
    crop.reset()
    if (fileInputRef.current) fileInputRef.current.value = ""
  }, [crop])

  const handleSave = useCallback(async () => {
    if (!pending) return

    setIsProcessing(true)
    setError(null)
    try {
      const output = pending.isAnimated
        ? pending.src
        : crop.croppedAreaPixels
          ? await getCroppedImg(pending.src, crop.croppedAreaPixels)
          : null

      if (!output) {
        setError("Please adjust the crop before saving.")
        return
      }

      onSave(output)
      onOpenChange(false)
    } catch (err) {
      console.error(err)
      setError("Failed to save bookmark icon. Please try again.")
    } finally {
      setIsProcessing(false)
    }
  }, [pending, crop.croppedAreaPixels, onSave, onOpenChange])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Customize bookmark</DialogTitle>
          <DialogDescription>
            Upload a photo or GIF to personalise the bookmark button.
            Animated GIFs are preserved automatically.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4 py-2">
          <Label>Icon</Label>

          {pending ? (
            <div className="flex flex-col gap-3">
              {pending.isAnimated ? (
                // Direct <img> so the animation plays in the preview.
                <div className="relative mx-auto w-[180px] h-[180px] rounded-full overflow-hidden bg-muted border border-border/60">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={pending.src}
                    alt=""
                    className="absolute inset-0 w-full h-full object-cover"
                    draggable={false}
                  />
                  <span
                    className={cn(
                      "absolute top-2 left-2 inline-flex items-center gap-1",
                      "px-2 py-0.5 rounded-md text-[10px] font-medium uppercase tracking-wide",
                      "bg-background/90 text-foreground border border-border/60"
                    )}
                  >
                    <Film className="w-3 h-3" aria-hidden="true" />
                    Animated GIF
                  </span>
                </div>
              ) : (
                <>
                  <div className="relative mx-auto w-full max-w-[240px] aspect-square rounded-lg overflow-hidden bg-muted">
                    <Cropper
                      image={pending.src}
                      crop={crop.crop}
                      zoom={crop.zoom}
                      aspect={1}
                      cropShape="round"
                      onCropChange={crop.setCrop}
                      onZoomChange={crop.setZoom}
                      onCropComplete={crop.onCropComplete}
                    />
                  </div>
                  <div className="flex items-center gap-3 px-1">
                    <ZoomOut className="w-4 h-4 text-muted-foreground shrink-0" />
                    <Slider
                      value={[crop.zoom]}
                      min={1}
                      max={3}
                      step={0.1}
                      onValueChange={([val]) => crop.setZoom(val)}
                      className="flex-1"
                    />
                    <ZoomIn className="w-4 h-4 text-muted-foreground shrink-0" />
                  </div>
                </>
              )}

              <div className="flex items-center justify-center gap-2">
                {!pending.isAnimated && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={crop.reset}
                    className="gap-1.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset
                  </Button>
                )}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleDropPending}
                  className="gap-1.5 text-destructive hover:text-destructive"
                >
                  <X className="w-3.5 h-3.5" />
                  Discard
                </Button>
              </div>
            </div>
          ) : (
            <div
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onClick={() => fileInputRef.current?.click()}
              className={cn(
                "relative mx-auto flex flex-col items-center justify-center gap-3",
                "w-full max-w-[240px] aspect-square rounded-full",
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

              {currentIcon && (
                <div className="absolute inset-0 rounded-full overflow-hidden opacity-25 pointer-events-none">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={currentIcon}
                    alt=""
                    className="w-full h-full object-cover"
                  />
                </div>
              )}

              <div className="relative z-10 p-3 rounded-full bg-background">
                <Upload className="w-5 h-5 text-muted-foreground" />
              </div>
              <p className="relative z-10 text-xs text-muted-foreground text-center px-6 leading-snug">
                {isProcessing
                  ? "Processing..."
                  : "Drop a photo or GIF, or click to browse"}
              </p>
            </div>
          )}

          {error && (
            <p className="text-sm text-destructive text-center" role="alert">
              {error}
            </p>
          )}
        </div>

        <DialogFooter className="flex-row items-center justify-between sm:justify-between gap-2">
          {currentIcon && onRemove ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                onRemove()
                onOpenChange(false)
              }}
              disabled={isProcessing}
              className="gap-1.5 text-destructive hover:text-destructive border-destructive/30"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Remove
            </Button>
          ) : (
            <span />
          )}

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isProcessing}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleSave}
              disabled={isProcessing || !pending}
            >
              {isProcessing ? "Saving..." : "Save icon"}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
