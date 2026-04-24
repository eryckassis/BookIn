"use client"

import { useRef, useState, type FormEvent } from "react"
import { useGSAP } from "@gsap/react"
import gsap from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"
import { Linkedin, Instagram } from "lucide-react"
import { AuthButton } from "@/components/auth/auth-button"

gsap.registerPlugin(useGSAP, ScrollTrigger)

/**
 * Navigation link groups rendered in the Footer's upper section.
 * Matches the Osmo reference: Product / Community / Membership.
 */
const LINK_GROUPS = [
  {
    title: "Product",
    links: [
      { label: "The Vault", href: "#" },
      { label: "Page Transition Course", href: "#", badge: "NEW" },
      { label: "Icon Library", href: "#" },
      { label: "Community", href: "#" },
      { label: "Easings", href: "#", badge: "NEW" },
    ],
  },
  {
    title: "Community",
    links: [
      { label: "Showcase", href: "#" },
      { label: "About Osmo", href: "#" },
      { label: "Updates", href: "#" },
    ],
  },
  {
    title: "Membership",
    links: [
      { label: "Collection", href: "#" },
      { label: "Pricing", href: "#" },
      { label: "FAQs", href: "#" },
      { label: "Support", href: "#" },
    ],
  },
] as const

/**
 * Single "X" social icon — lucide-react does not ship one, so we inline a
 * small SVG matching the Osmo footer's mark.
 */
function XIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={className}
      fill="currentColor"
    >
      <path d="M18.244 2H21.5l-7.5 8.57L22.5 22h-6.86l-5.37-6.95L3.9 22H.64l8.02-9.16L.5 2h6.99l4.86 6.43L18.244 2Zm-1.2 18h1.9L7.04 4H5.05l11.99 16Z" />
    </svg>
  )
}

/**
 * GiantTextReveal
 *
 * Huge "OSMO" lettering split into per-letter masks. Each letter lives in
 * an outer <span> with `overflow: hidden` and an inner translated <span>
 * that rises from `yPercent: 110` to `0` as the footer scrolls into view.
 *
 * We use GSAP's ScrollTrigger with `start: "top 80%"` so the reveal fires
 * once the footer is ~20% into the viewport.
 */
function GiantTextReveal({ text = "OSMO" }: { text?: string }) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const letterRefs = useRef<Array<HTMLSpanElement | null>>([])

  useGSAP(
    () => {
      const letters = letterRefs.current.filter(Boolean) as HTMLSpanElement[]
      if (letters.length === 0 || !wrapRef.current) return

      gsap.set(letters, { yPercent: 110 })

      gsap.to(letters, {
        yPercent: 0,
        duration: 1,
        ease: "power4.out",
        stagger: 0.08,
        scrollTrigger: {
          trigger: wrapRef.current,
          start: "top 85%",
          toggleActions: "play none none reverse",
        },
      })
    },
    { scope: wrapRef }
  )

  const chars = text.split("")

  return (
    <div
      ref={wrapRef}
      aria-label={text}
      className="relative w-full select-none overflow-hidden"
    >
      <p
        aria-hidden="true"
        className="flex w-full items-end justify-center font-sans text-[clamp(8rem,28vw,28rem)] font-bold leading-[0.85] tracking-[-0.05em] text-[#1a1a1a]"
      >
        {chars.map((char, i) => (
          <span
            key={`${char}-${i}`}
            className="inline-block overflow-hidden leading-[0.85]"
          >
            <span
              ref={(el) => {
                letterRefs.current[i] = el
              }}
              className="inline-block will-change-transform"
            >
              {char === " " ? "\u00A0" : char}
            </span>
          </span>
        ))}
      </p>
    </div>
  )
}

/**
 * Footer
 *
 * Global Osmo-style footer:
 *   - Top: newsletter (inline first-name + email + privacy + CTA)
 *   - Center: three columns of navigation links
 *   - Middle row: Login / Join Osmo + social icons
 *   - Huge "OSMO" reveal letters driven by ScrollTrigger
 *   - Base meta row with licensing/terms/copyright
 */
export function Footer({ brand = "OSMO" }: { brand?: string }) {
  const [firstName, setFirstName] = useState("")
  const [email, setEmail] = useState("")
  const [agreed, setAgreed] = useState(false)

  function handleSubscribe(e: FormEvent) {
    e.preventDefault()
    // UI/UX phase — no backend yet.
  }

  return (
    <footer className="relative w-full bg-[#f5f5f3] text-neutral-900">
      {/* --- Upper band: newsletter + link columns -------------------- */}
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-16 px-6 pt-20 pb-10 lg:flex-row lg:gap-10 lg:px-10">
        {/* Newsletter */}
        <div className="flex-1">
          <h3 className="text-lg font-medium text-neutral-900">
            Subscribe to the {brand} Newsletter
          </h3>
          <form
            onSubmit={handleSubscribe}
            className="mt-6 flex max-w-xl flex-col gap-4"
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                type="text"
                placeholder="First name"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className="w-full rounded-md bg-neutral-200/70 px-4 py-3 text-sm text-neutral-900 placeholder:text-neutral-400 outline-none transition-colors focus:bg-neutral-100 focus:ring-2 focus:ring-neutral-400/40"
              />
              <input
                type="email"
                placeholder="yourname@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-md bg-neutral-200/70 px-4 py-3 text-sm text-neutral-900 placeholder:text-neutral-400 outline-none transition-colors focus:bg-neutral-100 focus:ring-2 focus:ring-neutral-400/40"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <label className="flex cursor-pointer items-center gap-3 text-sm text-neutral-700">
                <span
                  onClick={(e) => {
                    e.preventDefault()
                    setAgreed((v) => !v)
                  }}
                  className={`grid size-5 place-items-center rounded-full border transition-colors ${
                    agreed
                      ? "border-neutral-900 bg-neutral-900"
                      : "border-neutral-300 bg-neutral-200"
                  }`}
                >
                  {agreed && (
                    <svg
                      viewBox="0 0 24 24"
                      className="size-3 text-white"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3"
                    >
                      <path d="M5 12l5 5L20 7" />
                    </svg>
                  )}
                </span>
                <span>
                  I agree to the{" "}
                  <a href="#" className="underline underline-offset-2">
                    Privacy Policy
                  </a>
                </span>
              </label>
              <AuthButton
                type="submit"
                variant="dark"
                size="sm"
                className="rounded-md"
                disabled={!agreed || !email}
              >
                Get updates
              </AuthButton>
            </div>
          </form>
        </div>

        {/* Link groups */}
        <nav className="grid flex-[1.3] grid-cols-1 gap-10 sm:grid-cols-3">
          {LINK_GROUPS.map((group) => (
            <div key={group.title}>
              <h4 className="text-sm font-semibold text-neutral-900">
                {group.title}
              </h4>
              <ul className="mt-4 space-y-3">
                {group.links.map((link) => (
                  <li key={link.label}>
                    <a
                      href={link.href}
                      className="group inline-flex items-center gap-2 text-sm text-neutral-600 transition-colors hover:text-neutral-900"
                    >
                      <span>{link.label}</span>
                      {"badge" in link && link.badge && (
                        <span className="rounded-md bg-[#7c3aed] px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider text-white">
                          {link.badge}
                        </span>
                      )}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>

      {/* --- Middle row: CTAs + socials -------------------------------- */}
      <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-6 px-6 pb-14 lg:px-10">
        <div className="flex items-center gap-3">
          <AuthButton variant="dark" size="sm" className="rounded-full">
            Login
          </AuthButton>
          <AuthButton variant="coral" size="sm" className="rounded-full">
            Join {brand}
          </AuthButton>
        </div>
        <div className="flex items-center gap-2">
          {[
            { Icon: Linkedin, href: "#", label: "LinkedIn" },
            { Icon: Instagram, href: "#", label: "Instagram" },
            { Icon: XIcon, href: "#", label: "X" },
          ].map(({ Icon, href, label }) => (
            <a
              key={label}
              href={href}
              aria-label={label}
              className="grid size-9 place-items-center rounded-full bg-neutral-200/70 text-neutral-700 transition-colors hover:bg-neutral-300 hover:text-neutral-900"
            >
              <Icon className="size-4" />
            </a>
          ))}
        </div>
      </div>

      {/* --- Huge text reveal ----------------------------------------- */}
      <div className="relative w-full overflow-hidden">
        <GiantTextReveal text={brand} />
      </div>

      {/* --- Base meta row -------------------------------------------- */}
      <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-4 px-6 pb-8 pt-4 lg:px-10">
        <ul className="flex flex-wrap gap-2 font-mono text-[10px] uppercase tracking-wider">
          {["Licensing", "T&Cs", "Privacy", "Cookies"].map((l) => (
            <li key={l}>
              <a
                href="#"
                className="rounded-full bg-neutral-900 px-2.5 py-1 text-neutral-100 transition-colors hover:bg-black"
              >
                {l}
              </a>
            </li>
          ))}
        </ul>
        <p className="font-mono text-[10px] uppercase tracking-wider text-neutral-500">
          © 2026 {brand} Supply B.V.
        </p>
        <p className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-neutral-500">
          <span>Created by</span>
          <span className="rounded-full bg-neutral-900 px-2.5 py-1 text-neutral-100">
            Dennis
          </span>
          <span className="rounded-full bg-[#c9b8ff] px-2.5 py-1 text-neutral-900">
            Ilja
          </span>
        </p>
      </div>
    </footer>
  )
}
