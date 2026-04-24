"use client"

import { useState, type FormEvent } from "react"
import { Eye, EyeOff } from "lucide-react"
import { AuthInput } from "./auth-input"
import { AuthButton } from "./auth-button"

interface LoginFormProps {
  onForgotPassword?: () => void
}

/**
 * LoginForm
 *
 * Controlled email + password form with a "Show password" toggle, matching
 * the Osmo reference: light off-white card, rounded-lg, generous padding,
 * purple primary CTA, and a centered "Forgot password?" link.
 *
 * Submission is currently a no-op (UI/UX phase only).
 */
export function LoginForm({ onForgotPassword }: LoginFormProps) {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    // No backend wiring yet — phase is 100% UI/UX.
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      <AuthInput
        label="Email"
        type="email"
        name="email"
        autoComplete="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />

      <div className="flex flex-col gap-2">
        <AuthInput
          label="Password"
          type={showPassword ? "text" : "password"}
          name="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <button
          type="button"
          onClick={() => setShowPassword((v) => !v)}
          className="self-end flex items-center gap-1.5 text-xs text-neutral-500 hover:text-neutral-800 transition-colors"
        >
          <span>{showPassword ? "Hide password" : "Show password"}</span>
          {showPassword ? (
            <EyeOff className="size-3.5" />
          ) : (
            <Eye className="size-3.5" />
          )}
        </button>
      </div>

      <AuthButton type="submit" variant="primary" className="mt-2 w-full">
        Login
      </AuthButton>

      <button
        type="button"
        onClick={onForgotPassword}
        className="text-center text-sm text-neutral-700 hover:text-neutral-900 transition-colors"
      >
        Forgot password?
      </button>
    </form>
  )
}
