"use client"

import { Suspense, useState } from "react"
import { useRouter } from "next/navigation"
import { useSearchParams } from "next/navigation"
import Link from "next/link"
import { Loader2 } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import type { UserRol } from "@/types/profiles"

type Paso = "form" | "confirmar"

// ── Componente principal ──────────────────────────────────────────────────────

function RegistroContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const next = searchParams.get("next") ?? "/"

  const [paso, setPaso]                 = useState<Paso>("form")
  const [nombre, setNombre]             = useState("")
  const [email, setEmail]               = useState("")
  const [password, setPassword]         = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [rol, setRol]                   = useState<UserRol>("cliente")
  const [loading, setLoading]           = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [error, setError]               = useState<string | null>(null)

  // ── Registro con email ────────────────────────────────────────────────────────

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    if (nombre.trim().length < 2) {
      setError("El nombre debe tener al menos 2 caracteres.")
      return
    }
    if (password.length < 8) {
      setError("La contraseña debe tener al menos 8 caracteres.")
      return
    }
    if (password !== confirmPassword) {
      setError("Las contraseñas no coinciden.")
      return
    }

    setLoading(true)

    const supabase = createClient()
    const { error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { nombre: nombre.trim(), rol },
      },
    })

    if (signUpError) {
      if (signUpError.message.includes("already registered")) {
        setError("Este correo ya está registrado. Intenta iniciar sesión.")
      } else {
        setError("Ocurrió un error al crear tu cuenta. Intenta de nuevo.")
      }
      setLoading(false)
      return
    }

    setPaso("confirmar")
  }

  // ── Registro con Google ───────────────────────────────────────────────────────

  const handleGoogle = async () => {
    setGoogleLoading(true)
    const supabase = createClient()
    const redirectTo =
      next && next !== "/"
        ? `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`
        : `${window.location.origin}/auth/callback`

    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo,
        scopes: "email profile",
      },
    })

    setGoogleLoading(false)
    setError("No se pudo conectar con Google. Intenta de nuevo.")
  }

  // ── Pantalla de confirmación ──────────────────────────────────────────────────

  if (paso === "confirmar") {
    return (
      <div className="w-full max-w-md">
        <div className="bg-white rounded-2xl border border-goparty-border shadow-sm p-8 text-center">
          <div className="w-14 h-14 rounded-full bg-goparty-accent-light flex items-center justify-center mx-auto mb-4">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
              <path d="M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z" fill="#00b8d8"/>
            </svg>
          </div>
          <h1 className="text-xl font-bold text-goparty-midnight mb-2 font-heading">
            Revisa tu correo
          </h1>
          <p className="text-sm text-goparty-text-secondary mb-2">
            Enviamos un enlace de confirmación a:
          </p>
          <p className="text-sm font-semibold text-goparty-midnight mb-4">{email}</p>
          <p className="text-sm text-goparty-text-secondary mb-6">
            Haz clic en el enlace del correo para activar tu cuenta y empezar a usar GOparty
            <span className="text-goparty-accent">!</span>
          </p>
          <button
            onClick={() => router.push("/login")}
            className="w-full px-4 py-2.5 text-sm font-semibold text-white bg-goparty-primary hover:bg-goparty-primary-dark rounded-[10px] transition-colors"
          >
            Ir a iniciar sesión
          </button>
        </div>
      </div>
    )
  }

  // ── Formulario de registro ────────────────────────────────────────────────────

  return (
    <div className="w-full max-w-md">
      <div className="bg-white rounded-2xl border border-goparty-border shadow-sm p-8">
        <h1 className="text-2xl font-bold text-goparty-midnight mb-1 font-heading">
          Crea tu cuenta
        </h1>
        <p className="text-sm text-goparty-text-secondary mb-6">
          Es gratis. Empieza a reservar en segundos.
        </p>

        {/* Google */}
        <button
          type="button"
          onClick={handleGoogle}
          disabled={googleLoading || loading}
          className="w-full flex items-center justify-center gap-3 px-4 py-2.5 border border-goparty-border rounded-[10px] text-sm font-semibold text-goparty-midnight hover:bg-goparty-muted disabled:opacity-60 transition-colors mb-1"
        >
          {googleLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <GoogleIcon />
          )}
          Continuar con Google
        </button>
        <p className="text-xs text-goparty-text-secondary text-center mb-4">
          Con Google te registrarás como <strong>cliente</strong>. Para anfitriones, usa el formulario.
        </p>

        {/* Divisor */}
        <div className="flex items-center gap-3 mb-4">
          <div className="flex-1 h-px bg-goparty-border" />
          <span className="text-xs text-goparty-text-secondary">o con correo</span>
          <div className="flex-1 h-px bg-goparty-border" />
        </div>

        {/* Formulario */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="nombre">Nombre completo</Label>
            <Input
              id="nombre"
              type="text"
              placeholder="Tu nombre"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              required
              autoComplete="name"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="email">Correo electrónico</Label>
            <Input
              id="email"
              type="email"
              placeholder="tú@correo.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="password">Contraseña</Label>
            <Input
              id="password"
              type="password"
              placeholder="Mínimo 8 caracteres"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="new-password"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="confirm-password">Confirmar contraseña</Label>
            <Input
              id="confirm-password"
              type="password"
              placeholder="Repite tu contraseña"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              autoComplete="new-password"
            />
          </div>

          {/* Selector de rol */}
          <div className="space-y-2">
            <Label>
              ¿Cómo vas a usar GOparty<span className="text-goparty-accent">!</span>?
            </Label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setRol("cliente")}
                className={`flex flex-col items-start gap-1 px-4 py-3 rounded-xl border-2 text-left transition-all ${
                  rol === "cliente"
                    ? "border-goparty-primary bg-blue-50"
                    : "border-goparty-border hover:border-goparty-primary/50 hover:bg-goparty-muted"
                }`}
              >
                <span className="text-lg">🎉</span>
                <span className="text-sm font-semibold text-goparty-midnight">Quiero rentar</span>
                <span className="text-xs text-goparty-text-secondary">Busco un salón</span>
              </button>
              <button
                type="button"
                onClick={() => setRol("propietario")}
                className={`flex flex-col items-start gap-1 px-4 py-3 rounded-xl border-2 text-left transition-all ${
                  rol === "propietario"
                    ? "border-goparty-primary bg-blue-50"
                    : "border-goparty-border hover:border-goparty-primary/50 hover:bg-goparty-muted"
                }`}
              >
                <span className="text-lg">🏛️</span>
                <span className="text-sm font-semibold text-goparty-midnight">Soy anfitrión</span>
                <span className="text-xs text-goparty-text-secondary">Tengo un salón</span>
              </button>
            </div>
          </div>

          {error && (
            <div className="flex items-start gap-2 text-sm text-red-700 bg-red-50 px-3 py-2.5 rounded-lg">
              <span className="shrink-0 mt-0.5">⚠</span>
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading || googleLoading}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-goparty-primary hover:bg-goparty-primary-dark disabled:opacity-60 rounded-[10px] transition-colors"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {loading ? "Creando cuenta..." : "Crear cuenta gratis"}
          </button>
        </form>

        <p className="text-xs text-center text-goparty-text-secondary mt-4">
          Al registrarte aceptas nuestros{" "}
          <Link href="/terminos" className="text-goparty-primary hover:underline">
            Términos de servicio
          </Link>{" "}
          y{" "}
          <Link href="/privacidad" className="text-goparty-primary hover:underline">
            Política de privacidad
          </Link>
          .
        </p>

        <p className="text-sm text-center text-goparty-text-secondary mt-4">
          ¿Ya tienes cuenta?{" "}
          <Link href="/login" className="text-goparty-primary font-semibold hover:underline">
            Inicia sesión
          </Link>
        </p>
      </div>
    </div>
  )
}

// ── Export con Suspense ───────────────────────────────────────────────────────

export default function RegistroPage() {
  return (
    <Suspense>
      <RegistroContent />
    </Suspense>
  )
}

// ── GoogleIcon ────────────────────────────────────────────────────────────────

function GoogleIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 18 18"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path d="M17.64 9.2045c0-.6381-.0573-1.2518-.1636-1.8409H9v3.4813h4.8436c-.2086 1.125-.8427 2.0782-1.7959 2.7164v2.2581h2.9087c1.7018-1.5668 2.685-3.874 2.685-6.615z" fill="#4285F4"/>
      <path d="M9 18c2.43 0 4.4673-.806 5.9564-2.1818l-2.9087-2.2582c-.806.54-1.8368.859-3.0477.859-2.3445 0-4.3282-1.5832-5.036-3.7104H.9574v2.3318A8.9997 8.9997 0 009 18z" fill="#34A853"/>
      <path d="M3.964 10.71A5.41 5.41 0 013.682 9c0-.5954.1023-1.1741.282-1.71V4.9582H.9574A8.9997 8.9997 0 000 9c0 1.452.3477 2.8268.9574 4.0418L3.964 10.71z" fill="#FBBC05"/>
      <path d="M9 3.5795c1.3214 0 2.5077.4541 3.4405 1.346l2.5813-2.5814C13.4632.8918 11.426 0 9 0A8.9997 8.9997 0 00.9574 4.9582L3.964 7.29C4.6718 5.1627 6.6555 3.5795 9 3.5795z" fill="#EA4335"/>
    </svg>
  )
}
