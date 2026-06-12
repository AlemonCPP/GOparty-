import { createServerClient } from "@supabase/ssr"
import { cookies } from "next/headers"
import { NextRequest, NextResponse } from "next/server"
import type { Database } from "@/types/database.types"

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const code      = searchParams.get("code")
  const tokenHash = searchParams.get("token_hash")
  const type      = searchParams.get("type")
  const next      = searchParams.get("next") ?? "/"

  const cookieStore = await cookies()
  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() { return cookieStore.getAll() },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          )
        },
      },
    }
  )

  // ── Recuperación de contraseña (email magic link) ─────────────────────────
  if (tokenHash && type === "recovery") {
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: "recovery",
    })
    if (!error) {
      return NextResponse.redirect(new URL("/auth/reset-password", request.url))
    }
    return NextResponse.redirect(new URL("/login?error=auth_error", request.url))
  }

  // ── OAuth PKCE (Google, etc.) ─────────────────────────────────────────────
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) {
      // Si se solicitó una ruta específica (e.g. desde proxy.ts), respetarla
      if (next && next !== "/") {
        return NextResponse.redirect(new URL(next, request.url))
      }

      // Redirigir por rol
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (user) {
        const { data: profileRaw } = await supabase
          .from("profiles")
          .select("rol")
          .eq("id", user.id)
          .single()
        const rol = (profileRaw as { rol: string } | null)?.rol
        if (rol === "propietario") {
          return NextResponse.redirect(new URL("/propietario/dashboard", request.url))
        }
        if (rol === "admin") {
          return NextResponse.redirect(new URL("/admin", request.url))
        }
      }
      return NextResponse.redirect(new URL("/", request.url))
    }
  }

  return NextResponse.redirect(new URL("/login?error=auth_error", request.url))
}
