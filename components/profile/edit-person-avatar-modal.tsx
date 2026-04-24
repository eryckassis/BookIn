"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import Cropper from "react-easy-crop"
import { Upload, X, ZoomIn, ZoomOut, RotateCcw, Film } from "lucide-react"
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
import type { Person } from "@/types/pdf"

/**
 * PendingAvatar
 *
 * Local upload buffer. We keep the source data URL + an `isAnimated` flag
 * so the save path can decide between "emit raw bytes" (GIFs — preserves
 * animation) and "run the canvas crop pipeline" (everything else).
 */
type PendingAvatar = {
  src: string
  isAnimated: boolean
}

interface EditPersonAvatarModalProps {
  person: Person | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onSave: (id: string, avatarUrl: string) => void
}

/**
 * EditPersonAvatarModal
 *
 * Lightweight, single-field modal used to attach or replace the circular
 * avatar image on a Follower / Following entry. Reuses the shared crop
 * primitives from `use-image-crop`:
 *
 *   - validateImageFile ........ accepts jpg/png/webp/gif
 *   - resizeImageTo1080p ....... static images are bounded to 1080p
 *   - isAnimatedFormat + readFileAsDataURL
 *                             ... GIFs skip the canvas path so animation
 *                                 isn't flattened to a single frame
 *   - useImageCrop + getCroppedImg
 *                             ... react-easy-crop state + canvas extract
 *
 * Crop shape is locked to `round` with a 1:1 aspect ratio because these
 * avatars render inside circular tiles on the profile view.
 */
export function EditPersonAvatarModal({
  person,
  open,
  onOpenChange,
  onSave,
}: EditPersonAvatarModalProps) {
  const [pending, setPending] = useState<PendingAvatar | null>(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const crop = useImageCrop({ aspectRatio: 1 })

  // Reset every transient piece of state when the modal re-opens or the
  // target person changes — otherwise the next open would show the previous
  // upload mid-crop.
  useEffect(() => {
    if (open) {
      setPending(null)
      setError(null)
      crop.reset()
      if (fileInputRef.current) fileInputRef.current.value = ""
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, person?.id])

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

  const handleRemove = useCallback(() => {
    setPending(null)
    crop.reset()
    if (fileInputRef.current) fileInputRef.current.value = ""
  }, [crop])

  const handleSave = useCallback(async () => {
    if (!person || !pending) return

    setIsProcessing(true)
    setError(null)
    try {
      // Animated GIF: emit the raw data URL so the browser can keep the
      // animation alive. Static images: run the crop extraction.
      const output = pending.isAnimated
        ? pending.src
        : crop.croppedAreaPixels
          ? await getCroppedImg(pending.src, crop.croppedAreaPixels)
          : null

      if (!output) {
        setError("Please adjust the crop before saving.")
        return
      }

      onSave(person.id, output)
      onOpenChange(false)
    } catch (err) {
      console.error(err)
      setError("Failed to save avatar. Please try again.")
    } finally {
      setIsProcessing(false)
    }
  }, [person, pending, crop.croppedAreaPixels, onSave, onOpenChange])

  if (!person) return null

  const currentPreview = person.avatarUrl

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit avatar</DialogTitle>
          <DialogDescription>
            Update the photo shown for{" "}
            <span className="font-medium text-foreground">{person.name}</span>.
            Animated GIFs are preserved automatically.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4 py-2">
          <Label>Photo</Label>

          {pending ? (
            <div className="flex flex-col gap-3">
              {pending.isAnimated ? (
                // GIF preview — no canvas touches the bytes, animation stays.
                <div className="relative mx-auto w-[220px] h-[220px] rounded-full overflow-hidden bg-muted border border-border/60">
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
                  <div className="relative mx-auto w-full max-w-[260px] aspect-square rounded-lg overflow-hidden bg-muted">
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
                  onClick={handleRemove}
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
                "relative mx-auto flex flex-col items-center justify-center gap-3",
                "w-full max-w-[260px] aspect-square rounded-full",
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

              {/* Faint current-avatar preview so the user sees what's being replaced. */}
              {currentPreview && (
                <div className="absolute inset-0 rounded-full overflow-hidden opacity-25 pointer-events-none">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={currentPreview}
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

        <DialogFooter>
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
            {isProcessing ? "Saving..." : "Save avatar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
