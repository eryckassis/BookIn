"use client"

import { forwardRef, type ButtonHTMLAttributes } from "react"
import { cn } from "@/lib/utils"

type Variant = "primary" | "dark" | "coral" | "ghost"
type Size = "md" | "sm"

export interface AuthButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
}

/**
 * AuthButton
 *
 * Shared button used in the Auth/Footer flows.
 * - `primary`: vibrant purple (login CTA)
 * - `dark`   : near-black pill ("Get updates", "Login" footer button)
 * - `coral`  : orange-red ("Join Osmo")
 * - `ghost`  : transparent with underline on hover (text links)
 */
export const AuthButton = forwardRef<HTMLButtonElement, AuthButtonProps>(
  function AuthButton(
    { variant = "primary", size = "md", className, children, ...rest },
    ref
  ) {
    const sizeCls =
      size === "sm"
        ? "px-5 py-2 text-sm"
        : "px-6 py-3.5 text-[15px]"

    const variantCls = {
      primary:
        "bg-[#7c3aed] text-white hover:bg-[#6d28d9] active:bg-[#5b21b6] shadow-sm",
      dark: "bg-[#1a1a1a] text-white hover:bg-[#2d2d2d] active:bg-[#000]",
      coral: "bg-[#ff5b3d] text-white hover:bg-[#ff4a29] active:bg-[#e43d1f]",
      ghost:
        "bg-transparent text-neutral-600 hover:text-neutral-900 underline-offset-4 hover:underline",
    }[variant]

    return (
      <button
        ref={ref}
        className={cn(
          "inline-flex items-center justify-center rounded-full font-medium",
          "transition-colors duration-200 outline-none",
          "focus-visible:ring-2 focus-visible:ring-[#7c3aed]/40 focus-visible:ring-offset-2",
          "disabled:opacity-50 disabled:pointer-events-none",
          sizeCls,
          variantCls,
          className
        )}
        {...rest}
      >
        {children}
      </button>
    )
  }
)
