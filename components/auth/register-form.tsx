"use client"

import { useMemo, useState, type FormEvent } from "react"
import { Eye, EyeOff } from "lucide-react"
import { AuthInput } from "./auth-input"
import { AuthButton } from "./auth-button"

/**
 * RegisterForm
 *
 * Reuses the same AuthInput/AuthButton primitives as <LoginForm /> (DRY),
 * adds Name + Confirm Password fields, and surfaces an inline mismatch
 * hint when the two password fields diverge.
 */
export function RegisterForm() {
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [confirm, setConfirm] = useState("")
  const [showPassword, setShowPassword] = useState(false)

  const mismatch = useMemo(
    () => confirm.length > 0 && password !== confirm,
    [password, confirm]
  )

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    // No backend wiring yet — phase is 100% UI/UX.
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      <AuthInput
        label="Name"
        type="text"
        name="name"
        autoComplete="name"
        value={name}
        onChange={(e) => setName(e.target.value)}
      />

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
          autoComplete="new-password"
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

      <AuthInput
        label="Confirm Password"
        type={showPassword ? "text" : "password"}
        name="confirm"
        autoComplete="new-password"
        value={confirm}
        onChange={(e) => setConfirm(e.target.value)}
        aria-invalid={mismatch}
      />

      {mismatch && (
        <p className="-mt-2 text-xs text-red-500">
          Passwords don&apos;t match yet.
        </p>
      )}

      <AuthButton
        type="submit"
        variant="primary"
        className="mt-2 w-full"
        disabled={mismatch || !password || !email || !name}
      >
        Create account
      </AuthButton>
    </form>
  )
}
