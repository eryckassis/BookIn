"use client"

import { AuthLayout } from "@/components/auth/auth-layout"
import { Footer } from "@/components/footer/footer"
import { SmoothScroll } from "@/components/auth/smooth-scroll"

/**
 * /auth route
 *
 * Dedicated entry point for the Phase-13 auth UI/UX. The page stacks:
 *   1. <AuthLayout /> — Login / Register card on a deep backdrop.
 *   2. <Footer /> — Global footer with newsletter, link columns, CTAs,
 *      socials, and the giant "OSMO" letters that reveal on scroll.
 *
 * The entire page is wrapped in <SmoothScroll /> which boots a single Lenis
 * instance and wires it into GSAP's ticker, so scrolling feels buttery and
 * the footer's ScrollTrigger-based letter reveal stays perfectly in sync
 * with Lenis' smoothed scroll position.
 */
export default function AuthPage() {
  return (
    <SmoothScroll>
      <main className="min-h-screen w-full bg-[#151513]">
        <AuthLayout />
        <Footer brand="OSMO" />
      </main>
    </SmoothScroll>
  )
}
