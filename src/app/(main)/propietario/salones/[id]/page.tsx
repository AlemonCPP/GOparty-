import { notFound, redirect } from "next/navigation"
import Link from "next/link"
import { ChevronRight, AlertTriangle } from "lucide-react"
import { createClient } from "@/lib/supabase/server"
import { SalonForm } from "@/components/propietario/SalonForm"
import { actualizarSalon, toggleEstadoSalon, eliminarSalon } from "../actions"
import type { SalonFormData } from "@/lib/validations/salon"

type TipoEvento = { id: string; nombre: string; slug: string }
type Servicio   = { id: string; nombre: string }

type SalonRow = {
  id: string
  nombre: string
  descripcion: string | null
  precio_base: number
  capacidad_maxima: number
  ciudad: string | null
  colonia: string | null
  direccion: string | null
  estado: string
  propietario_id: string
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()
  const { data } = await supabase
    .from("salones")
    .select("nombre")
    .eq("id", id)
    .single()

  const nombre = (data as unknown as { nombre: string } | null)?.nombre
  return { title: nombre ? `Editar ${nombre} — GOparty!` : "Editar salón — GOparty!" }
}

export default async function EditarSalonPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect(`/login?next=/propietario/salones/${id}`)

  // Fetch en paralelo: salón, tipos, servicios, relaciones actuales
  const [
    { data: salonRaw },
    { data: tiposRaw },
    { data: serviciosRaw },
    { data: salonTiposRaw },
    { data: salonServiciosRaw },
  ] = await Promise.all([
    supabase
      .from("salones")
      .select("id, nombre, descripcion, precio_base, capacidad_maxima, ciudad, colonia, direccion, estado, propietario_id")
      .eq("id", id)
      .eq("propietario_id", user.id)
      .single(),
    supabase.from("tipos_evento").select("id, nombre, slug").order("nombre"),
    supabase.from("servicios").select("id, nombre").order("nombre"),
    supabase.from("salon_tipos_evento").select("tipo_id").eq("salon_id", id),
    supabase.from("salon_servicios").select("servicio_id").eq("salon_id", id),
  ])

  const salon = salonRaw as unknown as SalonRow | null
  if (!salon) notFound()

  const tipos     = (tiposRaw as unknown as TipoEvento[])   ?? []
  const servicios = (serviciosRaw as unknown as Servicio[]) ?? []

  const tiposIds    = ((salonTiposRaw as unknown as { tipo_id: string }[] | null) ?? []).map((r) => r.tipo_id)
  const servicioIds = ((salonServiciosRaw as unknown as { servicio_id: string }[] | null) ?? []).map((r) => r.servicio_id)

  const defaultValues: Partial<SalonFormData> = {
    nombre:           salon.nombre,
    descripcion:      salon.descripcion ?? "",
    precio_base:      salon.precio_base,
    capacidad_maxima: salon.capacidad_maxima,
    ciudad:           salon.ciudad ?? "San Luis Potosí",
    colonia:          salon.colonia ?? "",
    direccion:        salon.direccion ?? "",
    tipos_evento_ids: tiposIds,
    servicio_ids:     servicioIds,
  }

  // Server action parcializada con el id del salón
  const updateAction = actualizarSalon.bind(null, id)

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5 text-xs text-goparty-text-secondary">
        <Link href="/propietario/salones" className="hover:text-goparty-midnight transition-colors">
          Mis salones
        </Link>
        <ChevronRight className="h-3 w-3 shrink-0" />
        <span className="text-goparty-midnight font-medium truncate max-w-[180px]">
          {salon.nombre}
        </span>
      </nav>

      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-goparty-midnight font-heading">Editar salón</h1>
          <p className="text-sm text-goparty-text-secondary mt-0.5">{salon.nombre}</p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href={`/salones/${salon.id}`}
            target="_blank"
            className="px-3.5 py-2 text-xs font-semibold text-goparty-text-secondary border border-goparty-border rounded-lg hover:bg-goparty-muted transition-colors"
          >
            Ver público
          </Link>
          <form action={toggleEstadoSalon}>
            <input type="hidden" name="id" value={salon.id} />
            <input type="hidden" name="estado" value={salon.estado} />
            <button
              type="submit"
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors ${
                salon.estado === "activo"
                  ? "text-amber-700 border-amber-200 hover:bg-amber-50"
                  : "text-emerald-700 border-emerald-200 hover:bg-emerald-50"
              }`}
            >
              {salon.estado === "activo" ? "Pausar salón" : "Activar salón"}
            </button>
          </form>
        </div>
      </div>

      {/* Formulario */}
      <div className="bg-white rounded-2xl border border-goparty-border p-6 lg:p-8">
        <SalonForm
          tipos={tipos}
          servicios={servicios}
          defaultValues={defaultValues}
          action={updateAction}
          submitLabel="Guardar cambios"
          cancelHref="/propietario/salones"
        />
      </div>

      {/* Zona de peligro */}
      <div className="bg-white rounded-2xl border border-red-200 p-6">
        <div className="flex items-start gap-3 mb-4">
          <AlertTriangle className="h-5 w-5 text-red-500 shrink-0 mt-0.5" />
          <div>
            <h3 className="text-sm font-bold text-red-800">Eliminar salón</h3>
            <p className="text-xs text-red-600 mt-0.5">
              Esta acción es permanente. Se eliminarán todas las fotos, datos y el historial del salón. Las reservas activas no serán afectadas.
            </p>
          </div>
        </div>
        <EliminarSalonForm salonId={salon.id} />
      </div>
    </div>
  )
}

// Componente separado para el formulario de eliminación
function EliminarSalonForm({ salonId }: { salonId: string }) {
  return (
    <form action={eliminarSalon}>
      <input type="hidden" name="id" value={salonId} />
      <button
        type="submit"
        className="px-4 py-2 text-xs font-semibold text-red-700 border border-red-300 rounded-lg hover:bg-red-50 transition-colors"
      >
        Eliminar permanentemente
      </button>
    </form>
  )
}
