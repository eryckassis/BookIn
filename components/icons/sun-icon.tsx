import type { SVGProps } from "react"

/**
 * Sun icon — matches the reference light-mode glyph.
 * Uses `currentColor` so we can style it with Tailwind text-* classes.
 */
export function SunIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 25 25"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="is--light-mode"
      aria-hidden="true"
      {...props}
    >
      <circle cx="12.5" cy="12.5" r="4" />
      <path d="M12.5996 4.6001V2.6001" />
      <path d="M12.5996 22.6001V20.6001" />
      <path d="M18.959 6.24027L19.669 5.53027" />
      <path d="M5.5293 19.67L6.2393 18.96" />
      <path d="M20.5996 12.6001H22.5996" />
      <path d="M2.59961 12.6001H4.59961" />
      <path d="M18.959 18.96L19.669 19.67" />
      <path d="M5.5293 5.53027L6.2393 6.24027" />
    </svg>
  )
}
