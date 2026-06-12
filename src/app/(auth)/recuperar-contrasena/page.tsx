"use client"

import { useState } from "react"
import Link from "next/link"
import { CheckCircle2, Loader2 } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export default function RecuperarContrasenaPage() {
  const [email, setEmail]   = useState("")
  const [loading, setLoading] = useState(false)
  const [sent, setSent]     = useState(false)
  const [error, setError]   = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const supabase = createClient()
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/callback?type=recovery&next=/auth/reset-password`,
    })

    if (resetError) {
      setError("Ocurrió un error. Verifica el correo e intenta de nuevo.")
      setLoading(false)
      return
    }

    setSent(true)
  }

  if (sent) {
    return (
      <div className="w-full max-w-md">
        <div className="bg-white rounded-2xl border border-goparty-border shadow-sm p-8 text-center">
          <div className="w-14 h-14 rounded-full bg-emerald-50 flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="h-7 w-7 text-emerald-600" />
          </div>
          <h1 className="text-xl font-bold text-goparty-midnight mb-2 font-heading">
            Revisa tu correo
          </h1>
          <p className="text-sm text-goparty-text-secondary mb-2">
            Si existe una cuenta con ese correo, recibirás un enlace para restablecer tu contraseña.
          </p>
          <p className="text-sm font-semibold text-goparty-midnight mb-6">{email}</p>
          <Link
            href="/login"
            className="inline-flex items-center justify-center w-full px-4 py-2.5 text-sm font-semibold text-white bg-goparty-primary hover:bg-goparty-primary-dark rounded-[10px] transition-colors"
          >
            Volver a iniciar sesión
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="w-full max-w-md">
      <div className="bg-white rounded-2xl border border-goparty-border shadow-sm p-8">
        <h1 className="text-2xl font-bold text-goparty-midnight mb-1 font-heading">
          Recuperar contraseña
        </h1>
        <p className="text-sm text-goparty-text-secondary mb-6">
          Ingresa tu correo y te enviaremos un enlace para restablecer tu contraseña.
        </p>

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
            {loading ? "Enviando..." : "Enviar enlace"}
          </button>
        </form>

        <p className="text-sm text-center text-goparty-text-secondary mt-6">
          <Link href="/login" className="text-goparty-primary font-semibold hover:underline">
            ← Volver al login
          </Link>
        </p>
      </div>
    </div>
  )
}
