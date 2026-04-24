import type { SVGProps } from "react"

/**
 * CoffeeIcon
 *
 * Stylised coffee mug used by the "Buy me a coffee" footer action.
 * Drawn as strokes that follow `currentColor` so the icon can inherit the
 * surrounding text colour (e.g. `text-vault-green` on the sidebar button,
 * `text-foreground` inside the modal header).
 *
 * Deliberate design choices:
 *  - Handle is a separate path so we can keep round caps without doubling
 *    up points at the join.
 *  - Steam trails are three wavy strokes with staggered lengths — reads as
 *    "coffee" more clearly than a straight triple-line glyph, and costs
 *    just six extra path segments vs. the static alternative.
 *  - View box 24x24 matches the rest of the Lucide icons used in the app
 *    so the component is a drop-in for any 16/20/24 slot.
 */
export function CoffeeIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {/* Steam — three wavy lines, staggered heights */}
      <path d="M7 3c.6.8.6 1.6 0 2.4-.6.8-.6 1.6 0 2.4" />
      <path d="M11 2.4c.6.8.6 1.6 0 2.4-.6.8-.6 1.6 0 2.4" />
      <path d="M15 3c.6.8.6 1.6 0 2.4-.6.8-.6 1.6 0 2.4" />

      {/* Mug body — tapered bottom for the stylised look */}
      <path d="M4 10h13v5a6 6 0 0 1-6 6h-1a6 6 0 0 1-6-6v-5z" />

      {/* Handle */}
      <path d="M17 11.5h1.5a2.5 2.5 0 0 1 0 5H17" />
    </svg>
  )
}
