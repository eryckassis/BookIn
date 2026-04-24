"use client"

import { useState, useCallback } from "react"
import type { Area, Point } from "react-easy-crop"

/**
 * Maximum image dimension (1080p constraint)
 * Images exceeding this will be resized proportionally
 */
const MAX_DIMENSION = 1080

export interface CropState {
  crop: Point
  zoom: number
  croppedAreaPixels: Area | null
}

export interface UseImageCropOptions {
  aspectRatio?: number
  initialZoom?: number
}

export interface UseImageCropReturn {
  crop: Point
  zoom: number
  croppedAreaPixels: Area | null
  setCrop: (crop: Point) => void
  setZoom: (zoom: number) => void
  onCropComplete: (croppedArea: Area, croppedAreaPixels: Area) => void
  reset: () => void
}

/**
 * useImageCrop
 * 
 * Custom hook for managing crop state with react-easy-crop.
 * Separates crop logic from UI following SOLID principles (SRP).
 */
export function useImageCrop({
  initialZoom = 1,
}: UseImageCropOptions = {}): UseImageCropReturn {
  const [crop, setCrop] = useState<Point>({ x: 0, y: 0 })
  const [zoom, setZoom] = useState(initialZoom)
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null)

  const onCropComplete = useCallback(
    (_croppedArea: Area, croppedAreaPixels: Area) => {
      setCroppedAreaPixels(croppedAreaPixels)
    },
    []
  )

  const reset = useCallback(() => {
    setCrop({ x: 0, y: 0 })
    setZoom(initialZoom)
    setCroppedAreaPixels(null)
  }, [initialZoom])

  return {
    crop,
    zoom,
    croppedAreaPixels,
    setCrop,
    setZoom,
    onCropComplete,
    reset,
  }
}

/**
 * Creates an HTMLImageElement from a source URL
 */
function createImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.addEventListener("load", () => resolve(image))
    image.addEventListener("error", (error) => reject(error))
    image.crossOrigin = "anonymous"
    image.src = url
  })
}

/**
 * getCroppedImg
 * 
 * Extracts the cropped portion of an image and resizes it to fit
 * within the MAX_DIMENSION (1080p) constraint.
 * 
 * @param imageSrc - Source URL of the original image
 * @param pixelCrop - The crop area in pixels
 * @returns Promise<string> - Data URL of the cropped and resized image
 */
export async function getCroppedImg(
  imageSrc: string,
  pixelCrop: Area
): Promise<string> {
  const image = await createImage(imageSrc)
  const canvas = document.createElement("canvas")
  const ctx = canvas.getContext("2d")

  if (!ctx) {
    throw new Error("No 2d context")
  }

  // Calculate the output dimensions respecting the 1080p limit
  let outputWidth = pixelCrop.width
  let outputHeight = pixelCrop.height

  if (outputWidth > MAX_DIMENSION || outputHeight > MAX_DIMENSION) {
    const scale = Math.min(
      MAX_DIMENSION / outputWidth,
      MAX_DIMENSION / outputHeight
    )
    outputWidth = Math.round(outputWidth * scale)
    outputHeight = Math.round(outputHeight * scale)
  }

  canvas.width = outputWidth
  canvas.height = outputHeight

  // Draw the cropped area onto the canvas
  ctx.drawImage(
    image,
    pixelCrop.x,
    pixelCrop.y,
    pixelCrop.width,
    pixelCrop.height,
    0,
    0,
    outputWidth,
    outputHeight
  )

  // Return as a data URL (high quality JPEG)
  return canvas.toDataURL("image/jpeg", 0.92)
}

/**
 * resizeImageTo1080p
 * 
 * Resizes an image to fit within 1080p constraints without cropping.
 * Useful for preprocessing images before entering the crop flow.
 * 
 * @param file - The image File object
 * @returns Promise<string> - Data URL of the resized image
 */
export async function resizeImageTo1080p(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    
    reader.onload = async (e) => {
      try {
        const result = e.target?.result as string
        const image = await createImage(result)

        let { width, height } = image

        // Only resize if larger than 1080p
        if (width <= MAX_DIMENSION && height <= MAX_DIMENSION) {
          resolve(result)
          return
        }

        const scale = Math.min(MAX_DIMENSION / width, MAX_DIMENSION / height)
        width = Math.round(width * scale)
        height = Math.round(height * scale)

        const canvas = document.createElement("canvas")
        canvas.width = width
        canvas.height = height

        const ctx = canvas.getContext("2d")
        if (!ctx) {
          reject(new Error("No 2d context"))
          return
        }

        ctx.drawImage(image, 0, 0, width, height)
        resolve(canvas.toDataURL("image/jpeg", 0.92))
      } catch (error) {
        reject(error)
      }
    }

    reader.onerror = () => reject(new Error("Failed to read file"))
    reader.readAsDataURL(file)
  })
}

/**
 * validateImageFile
 * 
 * Validates that a file is an acceptable image type
 */
export function validateImageFile(file: File): boolean {
  const validTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"]
  return validTypes.includes(file.type)
}

/**
 * isAnimatedFormat
 *
 * Returns true when the file is a format whose animation we must preserve
 * (currently: GIF). Canvas-based crop/resize would flatten such files to a
 * single frame, so callers should take a different code path for these.
 */
export function isAnimatedFormat(file: File): boolean {
  return file.type === "image/gif"
}

/**
 * readFileAsDataURL
 *
 * Thin FileReader promise wrapper. Used by the GIF-safe upload path where
 * we deliberately skip the canvas pipeline to keep the animation intact —
 * canvas.drawImage + toDataURL collapses animated GIFs to a single frame.
 */
export function readFileAsDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      const result = e.target?.result
      if (typeof result === "string") resolve(result)
      else reject(new Error("Unexpected FileReader result"))
    }
    reader.onerror = () => reject(new Error("Failed to read file"))
    reader.readAsDataURL(file)
  })
}

/**
 * MAX_ANIMATED_FILE_BYTES
 *
 * Soft cap for animated uploads. GIFs are not resized (animation preservation
 * rule) so we reject anything larger upfront to avoid bloating the store with
 * megabytes of base64 payload.
 */
export const MAX_ANIMATED_FILE_BYTES = 8 * 1024 * 1024 // 8 MB
