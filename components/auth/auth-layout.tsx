"use client"

import { useRef, useState } from "react"
import { useGSAP } from "@gsap/react"
import gsap from "gsap"
import { LoginForm } from "./login-form"
import { RegisterForm } from "./register-form"

gsap.registerPlugin(useGSAP)

type Mode = "login" | "register"

/**
 * AuthLayout
 *
 * Full-bleed auth screen composing:
 *   - Deep `#151513` backdrop
 *   - GSAP-driven <BackgroundArch /> of orbiting preview cards
 *   - A centered title ("Login" / "Join Osmo") that cross-fades when the
 *     visitor toggles between modes
 *   - A light card hosting the current form (LoginForm / RegisterForm)
 *   - A bottom toggle line to swap modes
 *
 * Mode transitions are animated with GSAP (fade + subtle lift) against the
 * card ref, and the title does an opposite fade in parallel for symmetry.
 */
export function AuthLayout() {
  const [mode, setMode] = useState<Mode>("login")
  const rootRef = useRef<HTMLDivElement>(null)
  const cardRef = useRef<HTMLDivElement>(null)
  const titleRef = useRef<HTMLHeadingElement>(null)

  // Re-run a small enter animation whenever the mode changes.
  useGSAP(
    () => {
      if (!cardRef.current || !titleRef.current) return
      gsap.fromTo(
        cardRef.current,
        { opacity: 0, y: 14 },
        { opacity: 1, y: 0, duration: 0.45, ease: "power3.out" }
      )
      gsap.fromTo(
        titleRef.current,
        { opacity: 0, y: 20 },
        { opacity: 1, y: 0, duration: 0.55, ease: "power3.out" }
      )
    },
    { scope: rootRef, dependencies: [mode] }
  )

  const isLogin = mode === "login"

  return (
    <section
      ref={rootRef}
      className="relative isolate flex min-h-screen w-full flex-col items-center justify-center overflow-hidden px-4 py-20"
      style={{ backgroundColor: "#151513" }}
    >
      {/* Title */}
      <h1
        ref={titleRef}
        className="relative z-10 mb-10 text-center font-sans text-6xl font-normal tracking-tight text-white md:text-7xl lg:text-8xl"
      >
        {isLogin ? "Login" : "Join Osmo"}
      </h1>

      {/* Auth card */}
      <div
        ref={cardRef}
        className="relative z-10 w-full max-w-md rounded-2xl bg-[#f5f5f5] p-8 shadow-2xl ring-1 ring-black/5 md:p-10"
      >
        {isLogin ? <LoginForm /> : <RegisterForm />}
      </div>

      {/* Toggle */}
      <p className="relative z-10 mt-8 text-center text-sm text-neutral-300">
        {isLogin ? (
          <>
            Don&apos;t have an account yet?{" "}
            <button
              type="button"
              onClick={() => setMode("register")}
              className="font-medium text-white underline underline-offset-4 hover:text-[#7c3aed] transition-colors"
            >
              Join Osmo
            </button>
          </>
        ) : (
          <>
            Already have an account?{" "}
            <button
              type="button"
              onClick={() => setMode("login")}
              className="font-medium text-white underline underline-offset-4 hover:text-[#7c3aed] transition-colors"
            >
              Login
            </button>
          </>
        )}
      </p>
    </section>
  )
}
