// Placeholder — se reemplaza con tipos generados en Fase 9:
// npx supabase gen types typescript --project-id TU_REF > src/types/database.types.ts

// GenericRelationship (igual que en @supabase/postgrest-js) para satisfacer extends GenericSchema
type GenericRelationship = {
  foreignKeyName: string
  columns: string[]
  isOneToOne?: boolean
  referencedRelation: string
  referencedColumns: string[]
}

type SalonEstadoDB = "activo" | "inactivo" | "pendiente"

export type Database = {
  public: {
    Tables: {
      // Tablas con definición explícita (necesario para INSERT/UPDATE correctamente tipados)
      salones: {
        Row: Record<string, unknown>
        Insert: {
          id?: string
          nombre: string
          slug: string
          descripcion?: string | null
          precio_base: number
          capacidad_maxima: number
          ciudad?: string | null
          colonia?: string | null
          direccion?: string | null
          lat?: number | null
          lng?: number | null
          verificado?: boolean
          estado?: SalonEstadoDB
          propietario_id: string
          calificacion_promedio?: number | null
          num_resenas?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          nombre?: string
          slug?: string
          descripcion?: string | null
          precio_base?: number
          capacidad_maxima?: number
          ciudad?: string | null
          colonia?: string | null
          direccion?: string | null
          lat?: number | null
          lng?: number | null
          verificado?: boolean
          estado?: SalonEstadoDB
          calificacion_promedio?: number | null
          num_resenas?: number
          updated_at?: string
        }
        Relationships: GenericRelationship[]
      }
      salon_tipos_evento: {
        Row: Record<string, unknown>
        Insert: { salon_id: string; tipo_id: string }
        Update: Record<string, unknown>
        Relationships: GenericRelationship[]
      }
      salon_servicios: {
        Row: Record<string, unknown>
        Insert: { salon_id: string; servicio_id: string }
        Update: Record<string, unknown>
        Relationships: GenericRelationship[]
      }
      // Tablas solo-lectura: tipo genérico es suficiente (resultados se castean con as unknown as T)
      [tableName: string]: {
        Row: Record<string, unknown>
        Insert: Record<string, unknown>
        Update: Record<string, unknown>
        Relationships: GenericRelationship[]
      }
    }
    Views: Record<
      string,
      { Row: Record<string, unknown>; Relationships: GenericRelationship[] }
    >
    Functions: Record<
      string,
      { Args: Record<string, unknown>; Returns: unknown }
    >
    Enums: Record<string, string[]>
    CompositeTypes: Record<string, unknown>
  }
}
