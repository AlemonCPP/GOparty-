import { redirect } from "next/navigation"
import Link from "next/link"
import { ChevronRight } from "lucide-react"
import { createClient } from "@/lib/supabase/server"
import { SalonForm } from "@/components/propietario/SalonForm"
import { crearSalon } from "../actions"

export const metadata = {
  title: "Nuevo salón — GOparty!",
}

type TipoEvento = { id: string; nombre: string; slug: string }
type Servicio   = { id: string; nombre: string }

export default async function NuevoSalonPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect("/login?next=/propietario/salones/nuevo")

  const [{ data: tiposRaw }, { data: serviciosRaw }] = await Promise.all([
    supabase.from("tipos_evento").select("id, nombre, slug").order("nombre"),
    supabase.from("servicios").select("id, nombre").order("nombre"),
  ])

  const tipos     = (tiposRaw as unknown as TipoEvento[])   ?? []
  const servicios = (serviciosRaw as unknown as Servicio[]) ?? []

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5 text-xs text-goparty-text-secondary">
        <Link href="/propietario/salones" className="hover:text-goparty-midnight transition-colors">
          Mis salones
        </Link>
        <ChevronRight className="h-3 w-3 shrink-0" />
        <span className="text-goparty-midnight font-medium">Nuevo salón</span>
      </nav>

      {/* Encabezado */}
      <div>
        <h1 className="text-2xl font-bold text-goparty-midnight font-heading">Nuevo salón</h1>
        <p className="text-sm text-goparty-text-secondary mt-0.5">
          Completa la información para publicar tu espacio en GOparty!
        </p>
      </div>

      {/* Formulario */}
      <div className="bg-white rounded-2xl border border-goparty-border p-6 lg:p-8">
        <SalonForm
          tipos={tipos}
          servicios={servicios}
          action={crearSalon}
          submitLabel="Publicar salón"
          cancelHref="/propietario/salones"
        />
      </div>
    </div>
  )
}
