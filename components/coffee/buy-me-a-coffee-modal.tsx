"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import Cropper from "react-easy-crop"
import {
  Check,
  Copy,
  Film,
  Heart,
  RotateCcw,
  Upload,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react"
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
import { CoffeeIcon } from "@/components/icons/coffee-icon"
import { cn } from "@/lib/utils"
import {
  MAX_ANIMATED_FILE_BYTES,
  getCroppedImg,
  isAnimatedFormat,
  readFileAsDataURL,
  resizeImageTo1080p,
  useImageCrop,
  validateImageFile,
} from "@/hooks/use-image-crop"

/**
 * PendingImage
 *
 * Mirrors the local-upload buffer used by the avatar / banner editors.
 * Keeping the shape identical makes it trivial to reuse helpers like
 * `getCroppedImg` + `readFileAsDataURL` without wrapping logic.
 */
type PendingImage = {
  src: string
  isAnimated: boolean
}

interface BuyMeACoffeeModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Already-saved personalisation image (if any). */
  currentImageUrl?: string
  /** Persists the cropped image (or GIF) back to the user profile. */
  onSaveImage: (dataUrl: string) => void
  /** Removes the saved personalisation image. */
  onRemoveImage: () => void
  /** Pix key string shown in the highlighted "tap-to-copy" field. */
  pixKey: string
}

/**
 * BuyMeACoffeeModal
 *
 * Phase-11 support modal. The body is split into three vertical slots:
 *
 *   1. Heading + thank-you copy (DialogHeader)
 *   2. Pix key — highlighted pill with inline copy button; toasting is
 *      local (2s "Copied!" label swap) to avoid pulling in a toast lib.
 *   3. Personalisation area — reuses the shared `useImageCrop` pipeline
 *      (react-easy-crop + canvas extractor) so the same UX that powers
 *      the avatar / banner editors also powers this one. GIFs bypass the
 *      canvas step so animation is preserved.
 *
 * Image persistence is delegated to the caller via `onSaveImage` /
 * `onRemoveImage` so the modal stays free of store coupling (SRP).
 */
export function BuyMeACoffeeModal({
  open,
  onOpenChange,
  currentImageUrl,
  onSaveImage,
  onRemoveImage,
  pixKey,
}: BuyMeACoffeeModalProps) {
  const [pending, setPending] = useState<PendingImage | null>(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const crop = useImageCrop({ aspectRatio: 1 })

  /*
   * Every time the modal (re-)opens we scrub any half-finished upload so
   * the next session starts clean. Mirrors the behaviour in
   * `EditPersonAvatarModal` — keeping things DRY across all crop flows.
   */
  useEffect(() => {
    if (open) {
      setPending(null)
      setError(null)
      setCopied(false)
      crop.reset()
      if (fileInputRef.current) fileInputRef.current.value = ""
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  /* Cleanup the copied-indicator timer when the modal unmounts. */
  useEffect(() => {
    if (!copied) return
    const t = window.setTimeout(() => setCopied(false), 2000)
    return () => window.clearTimeout(t)
  }, [copied])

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

  const handleDiscardPending = useCallback(() => {
    setPending(null)
    crop.reset()
    if (fileInputRef.current) fileInputRef.current.value = ""
  }, [crop])

  const handleCopyPix = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(pixKey)
      setCopied(true)
    } catch {
      /* Silent fail — Safari on HTTP will throw. Nothing the user can do. */
    }
  }, [pixKey])

  const handleSave = useCallback(async () => {
    if (!pending) {
      onOpenChange(false)
      return
    }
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

      onSaveImage(output)
      onOpenChange(false)
    } catch (err) {
      console.error(err)
      setError("Failed to save image. Please try again.")
    } finally {
      setIsProcessing(false)
    }
  }, [pending, crop.croppedAreaPixels, onSaveImage, onOpenChange])

  const hasSavedImage = !!currentImageUrl
  const showUploader = !pending && !hasSavedImage

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <div className="flex items-center gap-2 text-vault-green">
            <CoffeeIcon className="w-5 h-5" />
            <span className="text-xs font-semibold uppercase tracking-[0.18em]">
              Buy me a coffee
            </span>
          </div>
          <DialogTitle className="text-2xl font-light leading-tight text-pretty">
            Obrigado por apoiar o The Vault!
          </DialogTitle>
          <DialogDescription className="text-pretty leading-relaxed">
            Se o software te ajudou de alguma forma, considere mandar um café.
            Cada contribuição mantém o projeto rodando e me dá fôlego pra
            continuar melhorando as features que você já usa.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-5 py-2">
          {/* Pix key field ------------------------------------------------ */}
          <div className="flex flex-col gap-2">
            <Label className="flex items-center gap-1.5 text-xs uppercase tracking-wide text-muted-foreground">
              <Heart className="w-3 h-3" aria-hidden="true" />
              Chave Pix
            </Label>
            <button
              type="button"
              onClick={handleCopyPix}
              aria-label="Copy Pix key"
              className={cn(
                "group relative flex items-center justify-between gap-3",
                "px-4 py-3 rounded-xl text-left",
                "bg-muted/60 border border-border/70",
                "hover:bg-muted hover:border-vault-green/40",
                "transition-colors"
              )}
            >
              <span className="flex flex-col min-w-0">
                <span className="text-[11px] uppercase tracking-wide text-muted-foreground">
                  Aceito qualquer valor
                </span>
                <span
                  className={cn(
                    "text-sm font-mono font-medium text-foreground",
                    "truncate"
                  )}
                >
                  {pixKey}
                </span>
              </span>
              <span
                className={cn(
                  "flex items-center justify-center w-9 h-9 rounded-lg shrink-0",
                  "bg-background border border-border/70",
                  "group-hover:border-vault-green/60",
                  "transition-colors"
                )}
                aria-hidden="true"
              >
                {copied ? (
                  <Check className="w-4 h-4 text-vault-green" />
                ) : (
                  <Copy className="w-4 h-4 text-muted-foreground" />
                )}
              </span>
            </button>
            <p
              role="status"
              aria-live="polite"
              className={cn(
                "text-xs text-vault-green h-4 transition-opacity",
                copied ? "opacity-100" : "opacity-0"
              )}
            >
              Copiado para a área de transferência!
            </p>
          </div>

          {/* Personalisation area ---------------------------------------- */}
          <div className="flex flex-col gap-2">
            <Label className="text-xs uppercase tracking-wide text-muted-foreground">
              Sua foto ou GIF
            </Label>
            <p className="text-xs text-muted-foreground -mt-1">
              Personalize este card com uma imagem sua — ela fica salva no
              seu perfil e aparece aqui sempre que alguém abrir o modal.
            </p>

            {pending ? (
              /* Live crop preview */
              <div className="flex flex-col gap-3">
                {pending.isAnimated ? (
                  <div className="relative mx-auto w-[220px] h-[220px] rounded-2xl overflow-hidden bg-muted border border-border/60">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={pending.src || "/placeholder.svg"}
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
                    <div className="relative mx-auto w-full max-w-[260px] aspect-square rounded-2xl overflow-hidden bg-muted">
                      <Cropper
                        image={pending.src}
                        crop={crop.crop}
                        zoom={crop.zoom}
                        aspect={1}
                        cropShape="rect"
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
                    onClick={handleDiscardPending}
                    className="gap-1.5 text-destructive hover:text-destructive"
                  >
                    <X className="w-3.5 h-3.5" />
                    Discard
                  </Button>
                </div>
              </div>
            ) : hasSavedImage ? (
              /* Already saved — show preview + Replace / Remove CTAs */
              <div className="flex flex-col gap-3">
                <div className="relative mx-auto w-[200px] h-[200px] rounded-2xl overflow-hidden bg-muted border border-border/60">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={currentImageUrl || "/placeholder.svg"}
                    alt="Your Buy Me A Coffee personalisation"
                    className="absolute inset-0 w-full h-full object-cover"
                    draggable={false}
                  />
                </div>
                <div className="flex items-center justify-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => fileInputRef.current?.click()}
                    className="gap-1.5"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Replace
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={onRemoveImage}
                    className="gap-1.5 text-destructive hover:text-destructive"
                  >
                    <X className="w-3.5 h-3.5" />
                    Remove
                  </Button>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={handleInputChange}
                  className="sr-only"
                />
              </div>
            ) : null}

            {showUploader && (
              <div
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                onClick={() => fileInputRef.current?.click()}
                className={cn(
                  "relative mx-auto flex flex-col items-center justify-center gap-3",
                  "w-full max-w-[320px] aspect-[4/3] rounded-2xl",
                  "border-2 border-dashed border-border",
                  "bg-muted/40 hover:bg-muted/70 hover:border-vault-green/60",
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
                <div className="p-3 rounded-full bg-background border border-border/60">
                  <Upload className="w-5 h-5 text-muted-foreground" />
                </div>
                <p className="text-xs text-muted-foreground text-center px-6 leading-snug">
                  {isProcessing
                    ? "Processing..."
                    : "Drop a photo or GIF, or click to browse"}
                </p>
                <p className="text-[11px] text-muted-foreground/70 text-center">
                  JPEG · PNG · WebP · GIF
                </p>
              </div>
            )}

            {error && (
              <p
                className="text-sm text-destructive text-center"
                role="alert"
              >
                {error}
              </p>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isProcessing}
          >
            Fechar
          </Button>
          <Button
            type="button"
            onClick={handleSave}
            disabled={isProcessing || (!pending && !hasSavedImage)}
            className="gap-2"
          >
            <Heart className="w-3.5 h-3.5" aria-hidden="true" />
            {pending
              ? isProcessing
                ? "Salvando..."
                : "Salvar imagem"
              : "Obrigado!"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
