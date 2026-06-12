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

// ── Componente principal (necesita Suspense por useSearchParams) ───────────────

function LoginContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const next     = searchParams.get("next") ?? "/"
  const urlError = searchParams.get("error")

  const [email, setEmail]               = useState("")
  const [password, setPassword]         = useState("")
  const [loading, setLoading]           = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [error, setError] = useState<string | null>(
    urlError === "auth_error"
      ? "Hubo un problema al iniciar sesión con Google. Intenta de nuevo."
      : null
  )

  // ── Login con email ──────────────────────────────────────────────────────────

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const supabase = createClient()
    const { data, error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (signInError || !data.user) {
      setError("Correo o contraseña incorrectos. Intenta de nuevo.")
      setLoading(false)
      return
    }

    // Redirigir a la ruta solicitada si hay una
    if (next && next !== "/") {
      router.push(next)
      router.refresh()
      return
    }

    // Si no, redirigir por rol
    const { data: profile } = await supabase
      .from("profiles")
      .select("rol")
      .eq("id", data.user.id)
      .single()

    const rol = (profile as { rol: UserRol } | null)?.rol

    if (rol === "propietario") {
      router.push("/propietario/dashboard")
    } else if (rol === "admin") {
      router.push("/admin")
    } else {
      router.push("/")
    }
    router.refresh()
  }

  // ── Login con Google ─────────────────────────────────────────────────────────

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

    // Si llegamos aquí, el redirect no ocurrió (error inesperado)
    setGoogleLoading(false)
    setError("No se pudo conectar con Google. Intenta de nuevo.")
  }

  // ── Render ───────────────────────────────────────────────────────────────────

  return (
    <div className="w-full max-w-md">
      <div className="bg-white rounded-2xl border border-goparty-border shadow-sm p-8">
        <h1 className="text-2xl font-bold text-goparty-midnight mb-1 font-heading">
          Bienvenido de vuelta
        </h1>
        <p className="text-sm text-goparty-text-secondary mb-6">
          Inicia sesión en tu cuenta GOparty<span className="text-goparty-accent">!</span>
        </p>

        {/* Google */}
        <button
          type="button"
          onClick={handleGoogle}
          disabled={googleLoading || loading}
          className="w-full flex items-center justify-center gap-3 px-4 py-2.5 border border-goparty-border rounded-[10px] text-sm font-semibold text-goparty-midnight hover:bg-goparty-muted disabled:opacity-60 transition-colors mb-4"
        >
          {googleLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <GoogleIcon />
          )}
          Continuar con Google
        </button>

        {/* Divisor */}
        <div className="flex items-center gap-3 mb-4">
          <div className="flex-1 h-px bg-goparty-border" />
          <span className="text-xs text-goparty-text-secondary">o con correo</span>
          <div className="flex-1 h-px bg-goparty-border" />
        </div>

        {/* Formulario */}
        <form onSubmit={handleSubmit} className="space-y-4">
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
            <div className="flex items-center justify-between">
              <Label htmlFor="password">Contraseña</Label>
              <Link
                href="/recuperar-contrasena"
                className="text-xs text-goparty-primary hover:underline"
              >
                ¿Olvidaste tu contraseña?
              </Link>
            </div>
            <Input
              id="password"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
            />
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
            {loading ? "Ingresando..." : "Iniciar sesión"}
          </button>
        </form>

        <p className="text-sm text-center text-goparty-text-secondary mt-6">
          ¿No tienes cuenta?{" "}
          <Link href="/registro" className="text-goparty-primary font-semibold hover:underline">
            Regístrate gratis
          </Link>
        </p>
      </div>
    </div>
  )
}

// ── Export con Suspense (requerido por useSearchParams) ───────────────────────

export default function LoginPage() {
  return (
    <Suspense>
      <LoginContent />
    </Suspense>
  )
}

// ── GoogleIcon ─────────────────────────────────────────────────────────────────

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
