import Link from "next/link"
import Image from "next/image"
import { redirect } from "next/navigation"
import { Plus, Building2, Star, Users, Pencil } from "lucide-react"
import { createClient } from "@/lib/supabase/server"
import { toggleEstadoSalon } from "./actions"

export const metadata = {
  title: "Mis salones — GOparty!",
}

type SalonRow = {
  id: string
  nombre: string
  slug: string | null
  estado: string
  precio_base: number
  capacidad_maxima: number
  calificacion_promedio: number | null
  num_resenas: number
  fotos_salon: { url: string; orden: number }[]
}

export default async function PropietarioSalonesPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect("/login?next=/propietario/salones")

  const { data } = await supabase
    .from("salones")
    .select(
      "id, nombre, slug, estado, precio_base, capacidad_maxima, calificacion_promedio, num_resenas, fotos_salon(url, orden)"
    )
    .eq("propietario_id", user.id)
    .order("created_at", { ascending: false })

  const salones = (data as unknown as SalonRow[]) ?? []

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-goparty-midnight font-heading">Mis salones</h1>
          <p className="text-sm text-goparty-text-secondary mt-0.5">
            {salones.length === 0
              ? "Aún no tienes salones publicados"
              : `${salones.length} ${salones.length === 1 ? "salón" : "salones"}`}
          </p>
        </div>
        <Link
          href="/propietario/salones/nuevo"
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-goparty-primary hover:bg-goparty-primary-dark rounded-[10px] transition-colors"
        >
          <Plus className="h-4 w-4" />
          Nuevo salón
        </Link>
      </div>

      {salones.length === 0 ? (
        <EmptySalones />
      ) : (
        <div className="space-y-3">
          {salones.map((salon) => (
            <SalonListItem key={salon.id} salon={salon} />
          ))}
        </div>
      )}
    </div>
  )
}

// ── Subcomponentes ─────────────────────────────────────────────────────────────

function EstadoBadge({ estado }: { estado: string }) {
  const styles =
    estado === "activo"
      ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
      : estado === "pendiente"
      ? "bg-amber-50 text-amber-700 border border-amber-200"
      : "bg-slate-100 text-slate-600 border border-slate-200"

  const label =
    estado === "activo" ? "Activo" : estado === "pendiente" ? "Pendiente" : "Pausado"

  return (
    <span className={`inline-block text-xs font-semibold px-2.5 py-1 rounded-full ${styles}`}>
      {label}
    </span>
  )
}

function SalonListItem({ salon }: { salon: SalonRow }) {
  const fotos = [...salon.fotos_salon].sort((a, b) => a.orden - b.orden)
  const fotoUrl = fotos[0]?.url ?? null
  const esActivo = salon.estado === "activo"

  return (
    <div className="bg-white rounded-2xl border border-goparty-border overflow-hidden hover:shadow-[0_4px_16px_rgba(43,98,239,0.06)] transition-shadow">
      <div className="flex items-center gap-4 p-4">
        {/* Miniatura */}
        <div className="relative w-20 h-16 rounded-xl overflow-hidden shrink-0 bg-goparty-bg-soft">
          {fotoUrl ? (
            <Image src={fotoUrl} alt={salon.nombre} fill sizes="80px" className="object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <Building2 className="h-6 w-6 text-goparty-text-secondary" />
            </div>
          )}
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm font-bold text-goparty-midnight truncate">{salon.nombre}</h2>
                <EstadoBadge estado={salon.estado} />
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-0.5 text-xs text-goparty-text-secondary">
                <span>
                  {new Intl.NumberFormat("es-MX", {
                    style: "currency",
                    currency: "MXN",
                    maximumFractionDigits: 0,
                  }).format(salon.precio_base)}{" "}
                  / evento
                </span>
                <span className="flex items-center gap-1">
                  <Users className="h-3 w-3" />
                  {salon.capacidad_maxima} personas
                </span>
                {salon.calificacion_promedio != null && salon.num_resenas > 0 && (
                  <span className="flex items-center gap-1">
                    <Star className="h-3 w-3 fill-goparty-warning text-goparty-warning" />
                    {salon.calificacion_promedio.toFixed(1)} ({salon.num_resenas})
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Acciones */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Ver público */}
          <Link
            href={`/salones/${salon.id}`}
            target="_blank"
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-goparty-text-secondary border border-goparty-border rounded-lg hover:bg-goparty-muted transition-colors"
          >
            Ver
          </Link>

          {/* Editar */}
          <Link
            href={`/propietario/salones/${salon.id}`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-goparty-midnight border border-goparty-border rounded-lg hover:bg-goparty-muted transition-colors"
          >
            <Pencil className="h-3 w-3" />
            Editar
          </Link>

          {/* Toggle estado */}
          <form action={toggleEstadoSalon}>
            <input type="hidden" name="id" value={salon.id} />
            <input type="hidden" name="estado" value={salon.estado} />
            <button
              type="submit"
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
                esActivo
                  ? "text-amber-700 border-amber-200 hover:bg-amber-50"
                  : "text-emerald-700 border-emerald-200 hover:bg-emerald-50"
              }`}
            >
              {esActivo ? "Pausar" : "Activar"}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}

function EmptySalones() {
  return (
    <div className="bg-white rounded-2xl border border-dashed border-goparty-border px-8 py-16 text-center">
      <Building2 className="h-12 w-12 text-goparty-muted mx-auto mb-4" />
      <p className="text-base font-bold text-goparty-midnight">Publica tu primer salón</p>
      <p className="text-sm text-goparty-text-secondary mt-1 mb-5">
        Llega a cientos de clientes en San Luis Potosí
      </p>
      <Link
        href="/propietario/salones/nuevo"
        className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-goparty-primary hover:bg-goparty-primary-dark rounded-[10px] transition-colors"
      >
        <Plus className="h-4 w-4" />
        Agregar salón
      </Link>
    </div>
  )
}
