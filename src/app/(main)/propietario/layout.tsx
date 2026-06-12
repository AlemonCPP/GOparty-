import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import {
  PropietarioSidebar,
  PropietarioMobileNav,
} from "@/components/propietario/PropietarioSidebar"

export default async function PropietarioLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect("/login?next=/propietario/dashboard")

  const { data: profile } = await supabase
    .from("profiles")
    .select("rol, nombre")
    .eq("id", user.id)
    .single()

  let p = profile as { rol: string; nombre: string } | null

  // Si no hay perfil, el trigger de BD no corrió — crearlo desde los metadatos de registro
  if (!p) {
    const meta = user.user_metadata as { nombre?: string; rol?: string } | null
    const rol    = meta?.rol    ?? "cliente"
    const nombre = meta?.nombre ?? user.email?.split("@")[0] ?? "Usuario"

    const { data: creado } = await supabase
      .from("profiles")
      .upsert({ id: user.id, nombre, rol }, { onConflict: "id" })
      .select("rol, nombre")
      .single()

    p = (creado as { rol: string; nombre: string } | null)
  }

  if (p?.rol !== "propietario" && p?.rol !== "admin") redirect("/")

  const nombre = p?.nombre ?? user.email ?? "Propietario"

  return (
    <div className="bg-goparty-bg-soft min-h-screen">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
        <div className="flex gap-7 items-start">

          {/* Sidebar — solo desktop */}
          <aside className="hidden lg:block w-56 shrink-0">
            <div className="sticky top-24 bg-white rounded-2xl border border-goparty-border p-4">
              <div className="mb-4 pb-4 border-b border-goparty-border">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-goparty-text-secondary mb-0.5">
                  Panel de
                </p>
                <p className="text-sm font-bold text-goparty-midnight truncate">{nombre}</p>
              </div>
              <PropietarioSidebar />
            </div>
          </aside>

          {/* Contenido principal */}
          <main className="flex-1 min-w-0 pb-20 lg:pb-0">{children}</main>
        </div>
      </div>

      {/* Navegación móvil (bottom tab bar) */}
      <PropietarioMobileNav />
    </div>
  )
}
