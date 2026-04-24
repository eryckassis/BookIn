"use client"

import { useCallback, useRef, useState } from "react"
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
import { Input } from "@/components/ui/input"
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
import type { UserProfile } from "@/types/pdf"

interface EditProfileModalProps {
  profile: UserProfile
  open: boolean
  onOpenChange: (open: boolean) => void
  onSave: (updates: Partial<UserProfile>) => void
}

/**
 * Internal shape for a pending image edit.
 *
 * - `src` is always present while the user is editing this slot.
 * - `isAnimated` flags the GIF-preserve path: when true we skip cropping
 *   entirely and emit `src` verbatim on save.
 */
type PendingImage = {
  src: string
  isAnimated: boolean
}

/**
 * EditProfileModal
 *
 * Unified profile editor covering three fields:
 *   1. Display name (text input).
 *   2. Avatar (1:1 crop, animated GIFs bypass the canvas pipeline).
 *   3. Banner (3:1 crop, animated GIFs bypass the canvas pipeline).
 *
 * GIF handling rule:
 *   When `isAnimatedFormat(file)` is true we call `readFileAsDataURL` and
 *   store the raw data URL. No canvas touches the bytes so animation is
 *   preserved end-to-end. Static images continue through the existing
 *   `resizeImageTo1080p` + `getCroppedImg` pipeline used by EditCardModal.
 */
export function EditProfileModal({
  profile,
  open,
  onOpenChange,
  onSave,
}: EditProfileModalProps) {
  const [name, setName] = useState(profile.name)
  const [avatar, setAvatar] = useState<PendingImage | null>(null)
  const [banner, setBanner] = useState<PendingImage | null>(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Two independent crop controllers — same hook, different aspect ratios.
  // Each slot has its own zoom/pan state and its own captured pixel area.
  const avatarCrop = useImageCrop({ aspectRatio: 1 })
  const bannerCrop = useImageCrop({ aspectRatio: 3 })

  const avatarInputRef = useRef<HTMLInputElement>(null)
  const bannerInputRef = useRef<HTMLInputElement>(null)

  const resetLocalState = useCallback(() => {
    setName(profile.name)
    setAvatar(null)
    setBanner(null)
    setError(null)
    avatarCrop.reset()
    bannerCrop.reset()
  }, [profile.name, avatarCrop, bannerCrop])

  const handleOpenChange = useCallback(
    (isOpen: boolean) => {
      if (isOpen) resetLocalState()
      onOpenChange(isOpen)
    },
    [resetLocalState, onOpenChange]
  )

  /**
   * handleFileSelect
   *
   * Single entry point for both slots. The `slot` argument tells us which
   * state bucket receives the result. GIFs short-circuit the canvas path
   * to preserve animation; everything else goes through the 1080p resize
   * stage before being handed to react-easy-crop.
   */
  const handleFileSelect = useCallback(
    async (slot: "avatar" | "banner", file: File) => {
      setError(null)

      if (!validateImageFile(file)) {
        setError("Please select a JPEG, PNG, WebP, or GIF image.")
        return
      }

      try {
        setIsProcessing(true)

        if (isAnimatedFormat(file)) {
          // GIF-preserve path. We do NOT touch a canvas — doing so would
          // flatten the animation. The file size is bounded to avoid
          // storing multi-megabyte base64 strings.
          if (file.size > MAX_ANIMATED_FILE_BYTES) {
            setError("Animated GIFs must be 8 MB or smaller.")
            return
          }
          const src = await readFileAsDataURL(file)
          if (slot === "avatar") {
            setAvatar({ src, isAnimated: true })
            avatarCrop.reset()
          } else {
            setBanner({ src, isAnimated: true })
            bannerCrop.reset()
          }
          return
        }

        // Static image path: resize to 1080p ceiling before cropping.
        const src = await resizeImageTo1080p(file)
        if (slot === "avatar") {
          setAvatar({ src, isAnimated: false })
          avatarCrop.reset()
        } else {
          setBanner({ src, isAnimated: false })
          bannerCrop.reset()
        }
      } catch (err) {
        console.error(err)
        setError("Failed to process image. Please try again.")
      } finally {
        setIsProcessing(false)
      }
    },
    [avatarCrop, bannerCrop]
  )

  /**
   * resolveImageOutput
   *
   * Collapses a pending slot into the string that will be written into the
   * store, or `undefined` if the user hasn't touched that slot. For animated
   * uploads we return the raw data URL; for static we run the crop pipeline.
   */
  const resolveImageOutput = useCallback(
    async (
      pending: PendingImage | null,
      pixelCrop: ReturnType<typeof useImageCrop>["croppedAreaPixels"]
    ): Promise<string | undefined> => {
      if (!pending) return undefined
      if (pending.isAnimated) return pending.src
      if (!pixelCrop) return undefined
      return getCroppedImg(pending.src, pixelCrop)
    },
    []
  )

  const handleSave = useCallback(async () => {
    setIsProcessing(true)
    setError(null)
    try {
      const [nextAvatar, nextBanner] = await Promise.all([
        resolveImageOutput(avatar, avatarCrop.croppedAreaPixels),
        resolveImageOutput(banner, bannerCrop.croppedAreaPixels),
      ])

      const updates: Partial<UserProfile> = {
        name: name.trim() || profile.name,
      }
      if (nextAvatar !== undefined) updates.avatarUrl = nextAvatar
      if (nextBanner !== undefined) updates.bannerUrl = nextBanner

      onSave(updates)
      onOpenChange(false)
    } catch (err) {
      console.error(err)
      setError("Failed to save profile. Please try again.")
    } finally {
      setIsProcessing(false)
    }
  }, [
    avatar,
    banner,
    avatarCrop.croppedAreaPixels,
    bannerCrop.croppedAreaPixels,
    name,
    profile.name,
    onSave,
    onOpenChange,
    resolveImageOutput,
  ])

  const currentAvatarPreview = avatar?.src ?? profile.avatarUrl
  const currentBannerPreview = banner?.src ?? profile.bannerUrl

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit profile</DialogTitle>
          <DialogDescription>
            Update your display name, avatar, and cover banner. Animated GIFs
            are preserved automatically.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-6 py-4">
          {/* Name */}
          <div className="flex flex-col gap-2">
            <Label htmlFor="profile-name">Display name</Label>
            <Input
              id="profile-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              maxLength={40}
            />
          </div>

          {/* Banner editor — 3:1 */}
          <ImageSlot
            label="Cover banner"
            aspectRatio={3}
            pending={banner}
            currentPreview={currentBannerPreview}
            cropCtl={bannerCrop}
            isProcessing={isProcessing}
            inputRef={bannerInputRef}
            onFile={(f) => handleFileSelect("banner", f)}
            onRemove={() => {
              setBanner(null)
              bannerCrop.reset()
              if (bannerInputRef.current) bannerInputRef.current.value = ""
            }}
            dropZoneHint="Drop a banner or click to upload (3:1 ratio recommended)"
          />

          {/* Avatar editor — 1:1 */}
          <ImageSlot
            label="Avatar"
            aspectRatio={1}
            pending={avatar}
            currentPreview={currentAvatarPreview}
            cropCtl={avatarCrop}
            isProcessing={isProcessing}
            inputRef={avatarInputRef}
            onFile={(f) => handleFileSelect("avatar", f)}
            onRemove={() => {
              setAvatar(null)
              avatarCrop.reset()
              if (avatarInputRef.current) avatarInputRef.current.value = ""
            }}
            dropZoneHint="Drop a photo or GIF for your avatar"
            compact
          />

          {error && (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          )}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => handleOpenChange(false)}
            disabled={isProcessing}
          >
            Cancel
          </Button>
          <Button type="button" onClick={handleSave} disabled={isProcessing}>
            {isProcessing ? "Saving..." : "Save profile"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/* -------------------------------------------------------------------------- */
/*                              Internal helpers                              */
/* -------------------------------------------------------------------------- */

interface ImageSlotProps {
  label: string
  aspectRatio: number
  pending: PendingImage | null
  currentPreview: string | undefined
  cropCtl: ReturnType<typeof useImageCrop>
  isProcessing: boolean
  inputRef: React.RefObject<HTMLInputElement | null>
  onFile: (file: File) => void
  onRemove: () => void
  dropZoneHint: string
  compact?: boolean
}

/**
 * ImageSlot
 *
 * Reusable crop surface for a single image field. Handles three states:
 *  - empty drop zone (no pending upload, optionally shows current preview)
 *  - cropper (static pending upload, user can pan/zoom)
 *  - preview (animated GIF pending upload, crop is intentionally skipped
 *    so the animation is not flattened)
 */
function ImageSlot({
  label,
  aspectRatio,
  pending,
  currentPreview,
  cropCtl,
  isProcessing,
  inputRef,
  onFile,
  onRemove,
  dropZoneHint,
  compact,
}: ImageSlotProps) {
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    const file = e.dataTransfer.files[0]
    if (file) onFile(file)
  }
  const handleDragOver = (e: React.DragEvent) => e.preventDefault()
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) onFile(file)
  }

  // Avatar uses a tighter max width so the 1:1 crop box doesn't dwarf the modal.
  const wrapperMaxWidth = compact ? "max-w-[220px]" : ""

  return (
    <div className="flex flex-col gap-2">
      <Label>{label}</Label>

      {pending ? (
        <div className={cn("flex flex-col gap-3", wrapperMaxWidth)}>
          {pending.isAnimated ? (
            // GIF preview. We intentionally do NOT mount the Cropper here
            // because react-easy-crop draws to a canvas which would freeze
            // the animation. Static <img> preserves it.
            <div
              className="relative w-full rounded-lg overflow-hidden bg-muted"
              style={{ aspectRatio: String(aspectRatio) }}
            >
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
              <div
                className="relative w-full rounded-lg overflow-hidden bg-muted"
                style={{ aspectRatio: String(aspectRatio) }}
              >
                <Cropper
                  image={pending.src}
                  crop={cropCtl.crop}
                  zoom={cropCtl.zoom}
                  aspect={aspectRatio}
                  onCropChange={cropCtl.setCrop}
                  onZoomChange={cropCtl.setZoom}
                  onCropComplete={cropCtl.onCropComplete}
                  cropShape={aspectRatio === 1 ? "round" : "rect"}
                />
              </div>
              <div className="flex items-center gap-3 px-1">
                <ZoomOut className="w-4 h-4 text-muted-foreground shrink-0" />
                <Slider
                  value={[cropCtl.zoom]}
                  min={1}
                  max={3}
                  step={0.1}
                  onValueChange={([val]) => cropCtl.setZoom(val)}
                  className="flex-1"
                />
                <ZoomIn className="w-4 h-4 text-muted-foreground shrink-0" />
              </div>
            </>
          )}

          <div className="flex items-center gap-2">
            {!pending.isAnimated && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={cropCtl.reset}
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
              onClick={onRemove}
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
          onClick={() => inputRef.current?.click()}
          className={cn(
            "relative flex flex-col items-center justify-center gap-3",
            "w-full rounded-lg",
            "border-2 border-dashed border-border",
            "bg-muted/50 hover:bg-muted/80",
            "cursor-pointer transition-colors",
            wrapperMaxWidth,
            isProcessing && "opacity-50 pointer-events-none"
          )}
          style={{ aspectRatio: String(aspectRatio) }}
        >
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={handleInputChange}
            className="sr-only"
          />
          <div className="p-3 rounded-full bg-background">
            <Upload className="w-5 h-5 text-muted-foreground" />
          </div>
          <p className="text-xs text-muted-foreground text-center px-4">
            {isProcessing ? "Processing..." : dropZoneHint}
          </p>
          {currentPreview && (
            // Faint preview of the existing image so the user sees what's
            // currently stored while browsing for a replacement.
            <div className="absolute inset-0 rounded-lg overflow-hidden opacity-20 pointer-events-none">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={currentPreview}
                alt=""
                className="w-full h-full object-cover"
              />
            </div>
          )}
        </div>
      )}
    </div>
  )
}
