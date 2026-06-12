"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { CheckCircle2, Loader2, Eye, EyeOff } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export default function ResetPasswordPage() {
  const router = useRouter()
  const [password, setPassword]               = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [showPassword, setShowPassword]       = useState(false)
  const [loading, setLoading]                 = useState(false)
  const [done, setDone]                       = useState(false)
  const [error, setError]                     = useState<string | null>(null)
  const [sessionReady, setSessionReady]       = useState(false)

  // Verificar que hay una sesión activa (establecida por /auth/callback)
  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) {
        router.replace("/login?error=auth_error")
      } else {
        setSessionReady(true)
      }
    })
  }, [router])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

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
    const { error: updateError } = await supabase.auth.updateUser({ password })

    if (updateError) {
      setError("No se pudo actualizar la contraseña. El enlace puede haber expirado.")
      setLoading(false)
      return
    }

    setDone(true)
    // Cerrar sesión de recuperación y redirigir a login después de 2s
    setTimeout(() => {
      supabase.auth.signOut().then(() => router.push("/login"))
    }, 2000)
  }

  if (!sessionReady) {
    return (
      <div className="w-full max-w-md flex items-center justify-center py-16">
        <Loader2 className="h-6 w-6 animate-spin text-goparty-primary" />
      </div>
    )
  }

  if (done) {
    return (
      <div className="w-full max-w-md">
        <div className="bg-white rounded-2xl border border-goparty-border shadow-sm p-8 text-center">
          <div className="w-14 h-14 rounded-full bg-emerald-50 flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="h-7 w-7 text-emerald-600" />
          </div>
          <h1 className="text-xl font-bold text-goparty-midnight mb-2 font-heading">
            Contraseña actualizada
          </h1>
          <p className="text-sm text-goparty-text-secondary mb-6">
            Tu contraseña fue actualizada correctamente. Redirigiendo al login...
          </p>
          <Loader2 className="h-5 w-5 animate-spin text-goparty-primary mx-auto" />
        </div>
      </div>
    )
  }

  return (
    <div className="w-full max-w-md">
      <div className="bg-white rounded-2xl border border-goparty-border shadow-sm p-8">
        <h1 className="text-2xl font-bold text-goparty-midnight mb-1 font-heading">
          Nueva contraseña
        </h1>
        <p className="text-sm text-goparty-text-secondary mb-6">
          Elige una contraseña segura de al menos 8 caracteres.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="password">Nueva contraseña</Label>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder="Mínimo 8 caracteres"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="new-password"
                className="pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-goparty-text-secondary hover:text-goparty-midnight"
                aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="confirm-password">Confirmar contraseña</Label>
            <Input
              id="confirm-password"
              type={showPassword ? "text" : "password"}
              placeholder="Repite tu contraseña"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              autoComplete="new-password"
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
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-goparty-primary hover:bg-goparty-primary-dark disabled:opacity-60 rounded-[10px] transition-colors"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {loading ? "Actualizando..." : "Guardar contraseña"}
          </button>
        </form>

        <p className="text-sm text-center text-goparty-text-secondary mt-6">
          <Link href="/login" className="text-goparty-primary font-semibold hover:underline">
            Cancelar y volver al login
          </Link>
        </p>
      </div>
    </div>
  )
}
