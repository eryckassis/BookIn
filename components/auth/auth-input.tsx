"use client"

import { forwardRef, type InputHTMLAttributes } from "react"
import { cn } from "@/lib/utils"

/**
 * AuthInput
 *
 * Minimal input styled to match the Osmo Login/Register reference:
 * light gray filled background, no visible border in rest state, focus ring
 * in the brand purple. The floating uppercase label sits ABOVE the input
 * (not inside), so we accept an optional `label` prop and render a <label>
 * + <input> pair when provided.
 */
export interface AuthInputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  /** Optional right-side adornment (e.g. a "Show password" toggle). */
  adornment?: React.ReactNode
}

export const AuthInput = forwardRef<HTMLInputElement, AuthInputProps>(
  function AuthInput({ label, adornment, className, id, ...rest }, ref) {
    const inputId = id ?? rest.name
    return (
      <div className="flex flex-col gap-2">
        {label && (
          <label
            htmlFor={inputId}
            className="text-[11px] font-mono uppercase tracking-[0.08em] text-neutral-500"
          >
            {label}
          </label>
        )}
        <div className="relative">
          <input
            ref={ref}
            id={inputId}
            className={cn(
              "w-full rounded-md bg-neutral-200/70 px-4 py-3.5 text-sm text-neutral-900",
              "placeholder:text-neutral-400",
              "border border-transparent",
              "transition-colors outline-none",
              "focus:bg-neutral-100 focus:border-[#7c3aed]/40 focus:ring-2 focus:ring-[#7c3aed]/25",
              adornment && "pr-10",
              className
            )}
            {...rest}
          />
          {adornment && (
            <div className="absolute inset-y-0 right-3 flex items-center">
              {adornment}
            </div>
          )}
        </div>
      </div>
    )
  }
)
