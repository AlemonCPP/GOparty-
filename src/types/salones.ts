// Tipos para salones — reemplazar con database.types.ts generado por Supabase
// npx supabase gen types typescript --project-id <ref> > src/types/database.types.ts

export type SalonEstado = "activo" | "inactivo" | "pendiente"

export type SalonCardData = {
  id: string
  nombre: string
  slug: string
  precio_base: number
  capacidad_maxima: number
  ciudad: string
  colonia: string | null
  verificado: boolean
  calificacion_promedio: number | null
  num_resenas: number
  foto_url: string | null
}

export type TipoEvento =
  | "infantil"
  | "quinceanera"
  | "boda"
  | "adolescentes"
  | "adultos"
  | "cumpleanos"
  | "corporativo"

export const TIPOS_EVENTO: { value: TipoEvento; label: string }[] = [
  { value: "infantil",     label: "Fiesta infantil" },
  { value: "quinceanera",  label: "Quinceañera" },
  { value: "boda",         label: "Boda" },
  { value: "adolescentes", label: "Fiesta de adolescentes" },
  { value: "adultos",      label: "Evento de adultos" },
  { value: "cumpleanos",   label: "Cumpleaños" },
  { value: "corporativo",  label: "Corporativo" },
]
