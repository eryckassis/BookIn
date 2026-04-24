import type { SVGProps } from "react"

/**
 * Custom easing-curve glyph used in the sidebar (Easings entry).
 * Matches the diagonal rounded square containing a bezier curve
 * from the reference design.
 */
export function EasingIcon({
  className,
  ...props
}: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <rect x="3.5" y="3.5" width="17" height="17" rx="3.5" />
      <path d="M6.5 17.5 C 10 17.5 13 12 13 9 C 13 7 15 6.5 17.5 6.5" />
    </svg>
  )
}
