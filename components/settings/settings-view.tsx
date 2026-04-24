"use client"

import { useState } from "react"
import { Lock, Mail, User, Shield, Eye, EyeOff, Check } from "lucide-react"
import { cn } from "@/lib/utils"
import { BackButton } from "@/components/ui/back-button"
import type { UserProfile } from "@/types/pdf"

interface SettingsViewProps {
  profile: UserProfile
  onUpdateProfile: (patch: Partial<UserProfile>) => void
  onTogglePrivacy: (next: boolean) => void
  /**
   * Phase-19 — back-nav. When provided, renders a reusable BackButton
   * at the very top of the settings surface. We leave it optional so
   * callers that embed the settings elsewhere (a modal, say) can opt
   * out without having to render a dead arrow.
   */
  onBack?: () => void
}

/**
 * SettingsView — Phase-18 account settings page.
 *
 * Three mocked sections that exercise every new store action added in
 * Phase 18:
 *
 *  1. Profile basics — display name + email (persists via
 *     `updateProfile`).
 *  2. Security — change password UI wired to a local form that flashes
 *     a success toast on submit (backend is a mock; we never log
 *     passwords).
 *  3. Privacy — the key new feature: toggle the account between
 *     public / private. Flipping it patches `profile.isPrivate`, which
 *     the public-profile page then respects with a lock-screen for
 *     non-followers.
 *
 * The layout is deliberately form-heavy and centred; nothing here
 * needs animations — the page is goal-oriented and should feel stable.
 */
export function SettingsView({
  profile,
  onUpdateProfile,
  onTogglePrivacy,
  onBack,
}: SettingsViewProps) {
  /* Local form state so typing doesn't thrash the global store. We
     flush on blur / submit to keep the profile header in sync. */
  const [name, setName] = useState(profile.name)
  const [email, setEmail] = useState(profile.email ?? "")
  const [currentPw, setCurrentPw] = useState("")
  const [newPw, setNewPw] = useState("")
  const [showPw, setShowPw] = useState(false)
  const [savedProfile, setSavedProfile] = useState(false)
  const [savedPw, setSavedPw] = useState(false)

  const commitProfile = () => {
    if (name === profile.name && email === (profile.email ?? "")) return
    onUpdateProfile({ name, email: email || undefined })
    setSavedProfile(true)
    window.setTimeout(() => setSavedProfile(false), 1800)
  }

  const submitPassword = (e: React.FormEvent) => {
    e.preventDefault()
    // Mock: we just flash a success banner. A real backend would verify
    // `currentPw` and rotate the hash. We deliberately don't keep the
    // values around after the flash.
    if (!currentPw || newPw.length < 8) return
    setCurrentPw("")
    setNewPw("")
    setSavedPw(true)
    window.setTimeout(() => setSavedPw(false), 1800)
  }

  return (
    <section
      aria-label="Configurações da conta"
      className="px-8 pt-10 pb-20 max-w-3xl mx-auto"
    >
      {/* Phase-19 — top-left back nav. Rendered before the header so
          the eye lands on "Voltar" first when the page scrolls in. */}
      {onBack && (
        <div className="mb-6">
          <BackButton
            onClick={onBack}
            ariaLabel="Voltar para a biblioteca"
          />
        </div>
      )}

      <header className="mb-10">
        <h1 className="text-3xl font-semibold tracking-tight text-foreground">
          Configurações
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Gerencie seus dados pessoais, segurança e privacidade.
        </p>
      </header>

      {/* ----------------------------- Profile ----------------------------- */}
      <Panel
        icon={<User className="w-4 h-4" />}
        title="Perfil"
        hint="Estas informações aparecem na sua página pública."
      >
        <FieldRow label="Nome de exibição" htmlFor="settings-name">
          <input
            id="settings-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onBlur={commitProfile}
            className={inputClass}
          />
        </FieldRow>
        <FieldRow label="E-mail" htmlFor="settings-email">
          <div className="relative">
            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              id="settings-email"
              type="email"
              value={email}
              placeholder="voce@email.com"
              onChange={(e) => setEmail(e.target.value)}
              onBlur={commitProfile}
              className={cn(inputClass, "pl-9")}
            />
          </div>
        </FieldRow>
        {savedProfile && <SavedPill>Perfil atualizado</SavedPill>}
      </Panel>

      {/* ----------------------------- Security ---------------------------- */}
      <Panel
        icon={<Lock className="w-4 h-4" />}
        title="Segurança"
        hint="Troque sua senha periodicamente."
      >
        <form onSubmit={submitPassword} className="flex flex-col gap-4">
          <FieldRow label="Senha atual" htmlFor="settings-cur-pw">
            <input
              id="settings-cur-pw"
              type={showPw ? "text" : "password"}
              value={currentPw}
              onChange={(e) => setCurrentPw(e.target.value)}
              autoComplete="current-password"
              className={inputClass}
            />
          </FieldRow>
          <FieldRow
            label="Nova senha"
            htmlFor="settings-new-pw"
            hint="Mínimo de 8 caracteres."
          >
            <div className="relative">
              <input
                id="settings-new-pw"
                type={showPw ? "text" : "password"}
                value={newPw}
                onChange={(e) => setNewPw(e.target.value)}
                autoComplete="new-password"
                className={cn(inputClass, "pr-11")}
              />
              <button
                type="button"
                onClick={() => setShowPw((s) => !s)}
                aria-label={showPw ? "Esconder senha" : "Mostrar senha"}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted"
              >
                {showPw ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </FieldRow>
          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={!currentPw || newPw.length < 8}
              className={cn(
                "px-4 h-10 rounded-lg text-sm font-semibold transition-colors",
                "bg-[color:var(--sidebar-brand)] text-white",
                "hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed"
              )}
            >
              Atualizar senha
            </button>
            {savedPw && <SavedPill>Senha atualizada</SavedPill>}
          </div>
        </form>
      </Panel>

      {/* ----------------------------- Privacy ----------------------------- */}
      <Panel
        icon={<Shield className="w-4 h-4" />}
        title="Privacidade"
        hint="Controle quem pode ver seus livros, clubes e insights."
      >
        <div className="flex items-start justify-between gap-6">
          <div>
            <h3 className="text-sm font-semibold text-foreground">
              Perfil privado
            </h3>
            <p className="text-sm text-muted-foreground mt-1 leading-relaxed">
              Quando ativo, apenas seguidores aprovados podem ver Top
              Books, clubes e insights. Novos seguidores precisarão
              enviar pedido.
            </p>
          </div>
          <PrivacyToggle
            value={profile.isPrivate ?? false}
            onChange={onTogglePrivacy}
          />
        </div>
      </Panel>
    </section>
  )
}

/* -------------------------------------------------------------------------- */
/*                                  Atoms                                     */
/* -------------------------------------------------------------------------- */

const inputClass = cn(
  "w-full h-10 px-3 rounded-lg",
  "bg-muted/50 text-foreground placeholder:text-muted-foreground",
  "border border-border focus:border-[color:var(--sidebar-brand)]",
  "outline-none transition-colors"
)

function Panel({
  icon,
  title,
  hint,
  children,
}: {
  icon: React.ReactNode
  title: string
  hint?: string
  children: React.ReactNode
}) {
  return (
    <section className="rounded-2xl border border-border bg-card p-6 mb-6">
      <header className="flex items-center gap-3 mb-5">
        <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-muted text-foreground">
          {icon}
        </span>
        <div>
          <h2 className="text-base font-semibold text-foreground leading-none">
            {title}
          </h2>
          {hint && (
            <p className="text-xs text-muted-foreground mt-1">{hint}</p>
          )}
        </div>
      </header>
      <div className="flex flex-col gap-4">{children}</div>
    </section>
  )
}

function FieldRow({
  label,
  htmlFor,
  hint,
  children,
}: {
  label: string
  htmlFor?: string
  hint?: string
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={htmlFor}
        className="text-xs font-medium uppercase tracking-wide text-muted-foreground"
      >
        {label}
      </label>
      {children}
      {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
    </div>
  )
}

function SavedPill({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-500">
      <Check className="w-3.5 h-3.5" /> {children}
    </span>
  )
}

function PrivacyToggle({
  value,
  onChange,
}: {
  value: boolean
  onChange: (next: boolean) => void
}) {
  /*
   * Phase-19 — visual fix.
   *
   * The previous knob was 24×24 inside a 48×28 track. The offsets
   * `translate-x-0.5` / `translate-x-5` (2 / 20 px) looked pinched on
   * the OFF side and bumped up against the right edge on ON. We now use
   * a 22×22 knob inside a 44×26 track with a symmetric 2 px inset, so
   * the knob slides exactly (track − knob − 2×inset = 18 px) to the
   * right when ON. Equal visual padding on both states, no more
   * "bouncing" transition.
   */
  return (
    <button
      type="button"
      role="switch"
      aria-checked={value}
      onClick={() => onChange(!value)}
      className={cn(
        "relative shrink-0 w-11 h-6 rounded-full transition-colors",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--sidebar-brand)]",
        value
          ? "bg-[color:var(--sidebar-brand)]"
          : "bg-muted border border-border"
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "absolute top-0.5 left-0.5",
          "w-5 h-5 rounded-full bg-background shadow",
          "transition-transform duration-200 ease-out",
          value ? "translate-x-5" : "translate-x-0"
        )}
      />
    </button>
  )
}
