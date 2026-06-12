import Link from "next/link"
import { createClient } from "@/lib/supabase/server"
import { SalonCard, SalonCardSkeleton } from "./SalonCard"
import type { SalonCardData } from "@/types/salones"

const POR_PAGINA = 12

export type SalonesParams = {
  tipo?:       string | string[]
  precio_min?: string | string[]
  precio_max?: string | string[]
  personas?:   string | string[]
  pagina?:     string | string[]
  orden?:      string | string[]
  fecha?:      string | string[]
  q?:          string | string[]
}

function str(v: string | string[] | undefined): string {
  return Array.isArray(v) ? v[0] : v ?? ""
}

function buildUrl(params: SalonesParams, nuevaPagina: number): string {
  const p = new URLSearchParams()
  const tipo      = str(params.tipo)
  const precioMin = str(params.precio_min)
  const precioMax = str(params.precio_max)
  const personas  = str(params.personas)
  const orden     = str(params.orden)
  const fecha     = str(params.fecha)
  const q         = str(params.q)

  if (tipo)      p.set("tipo",       tipo)
  if (precioMin) p.set("precio_min", precioMin)
  if (precioMax) p.set("precio_max", precioMax)
  if (personas)  p.set("personas",   personas)
  if (orden && orden !== "relevancia") p.set("orden", orden)
  if (fecha)     p.set("fecha",      fecha)
  if (q)         p.set("q",         q)
  if (nuevaPagina > 1) p.set("pagina", String(nuevaPagina))

  const qs = p.toString()
  return `/salones${qs ? `?${qs}` : ""}`
}

async function fetchSalones(params: SalonesParams) {
  const supabase = await createClient()

  const tipo      = str(params.tipo)
  const precioMin = str(params.precio_min)
  const precioMax = str(params.precio_max)
  const personas  = str(params.personas)
  const pagina    = Math.max(1, parseInt(str(params.pagina) || "1", 10))
  const orden     = str(params.orden) || "relevancia"
  const q         = str(params.q).trim()
  const offset    = (pagina - 1) * POR_PAGINA

  // Filtro por tipo: buscar salon_ids que tengan ese tipo_evento
  let idsPermitidos: string[] | null = null
  if (tipo) {
    const { data: tipoData } = await supabase
      .from("tipos_evento")
      .select("id")
      .eq("slug", tipo)
      .single()

    if (!tipoData) return { salones: [], total: 0 }

    const { data: relaciones } = await supabase
      .from("salon_tipos_evento")
      .select("salon_id")
      .eq("tipo_id", (tipoData as { id: string }).id)

    idsPermitidos = (relaciones as unknown as { salon_id: string }[] | null)?.map((r) => r.salon_id) ?? []
    if (idsPermitidos.length === 0) return { salones: [], total: 0 }
  }

  // Query principal
  let query = supabase
    .from("salones")
    .select(
      `id, nombre, slug, precio_base, capacidad_maxima,
       ciudad, colonia, verificado, calificacion_promedio,
       num_resenas, fotos_salon(url, orden)`,
      { count: "exact" }
    )
    .eq("estado", "activo")

  if (idsPermitidos !== null) query = query.in("id", idsPermitidos)
  if (precioMin) query = query.gte("precio_base", parseInt(precioMin, 10))
  if (precioMax) query = query.lte("precio_base", parseInt(precioMax, 10))
  if (personas)  query = query.gte("capacidad_maxima", parseInt(personas, 10))
  if (q)         query = query.ilike("nombre", `%${q}%`)

  if (orden === "precio_asc")   query = query.order("precio_base", { ascending: true })
  else if (orden === "precio_desc")  query = query.order("precio_base", { ascending: false })
  else if (orden === "calificacion") query = query.order("calificacion_promedio", { ascending: false })
  else query = query.order("verificado", { ascending: false }).order("calificacion_promedio", { ascending: false })

  query = query.range(offset, offset + POR_PAGINA - 1)

  const { data, error, count } = await query

  if (error || !data) return { salones: [], total: 0 }

  const salones: SalonCardData[] = data.map((s: Record<string, unknown>) => ({
    id:                    String(s.id),
    nombre:                String(s.nombre),
    slug:                  String(s.slug ?? s.id),
    precio_base:           Number(s.precio_base),
    capacidad_maxima:      Number(s.capacidad_maxima),
    ciudad:                String(s.ciudad ?? "San Luis Potosí"),
    colonia:               s.colonia ? String(s.colonia) : null,
    verificado:            Boolean(s.verificado),
    calificacion_promedio: s.calificacion_promedio != null ? Number(s.calificacion_promedio) : null,
    num_resenas:           Number(s.num_resenas ?? 0),
    foto_url: ((): string | null => {
      const fotos = s.fotos_salon
      if (!Array.isArray(fotos) || fotos.length === 0) return null
      return String(
        (fotos as { url: string; orden: number }[]).sort((a, b) => a.orden - b.orden)[0].url
      )
    })(),
  }))

  return { salones, total: count ?? 0 }
}

// ── Componente principal ────────────────────────────────────────────────────────

export async function SalonesResultados({ params }: { params: SalonesParams }) {
  const { salones, total } = await fetchSalones(params)

  const pagina      = Math.max(1, parseInt(str(params.pagina) || "1", 10))
  const totalPags   = Math.ceil(total / POR_PAGINA)
  const inicioNum   = (pagina - 1) * POR_PAGINA + 1
  const finNum      = Math.min(pagina * POR_PAGINA, total)

  const countLabel =
    total === 0 ? "No encontramos salones con esos filtros" :
    total === 1 ? "1 salón encontrado" :
    `${inicioNum}–${finNum} de ${total.toLocaleString("es-MX")} salones`

  return (
    <section>
      <p className="text-sm text-goparty-text-secondary mb-5">{countLabel}</p>

      {salones.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-goparty-border bg-goparty-bg-soft px-8 py-16 text-center">
          <p className="text-base font-semibold text-goparty-midnight">
            Sin resultados
          </p>
          <p className="mt-1 text-sm text-goparty-text-secondary">
            Ajusta los filtros o amplía el rango de búsqueda.
          </p>
          <Link
            href="/salones"
            className="mt-4 inline-block text-sm font-semibold text-goparty-primary hover:underline"
          >
            Ver todos los salones
          </Link>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
            {salones.map((salon) => (
              <SalonCard key={salon.id} salon={salon} />
            ))}
          </div>

          {totalPags > 1 && (
            <nav
              aria-label="Paginación"
              className="mt-10 flex items-center justify-center gap-3"
            >
              <Link
                href={buildUrl(params, pagina - 1)}
                aria-disabled={pagina <= 1}
                className={`px-4 py-2 text-sm font-semibold rounded-[10px] border transition-colors ${
                  pagina <= 1
                    ? "opacity-40 pointer-events-none border-goparty-border text-goparty-text-secondary"
                    : "border-goparty-border text-goparty-midnight hover:bg-goparty-muted"
                }`}
              >
                ← Anterior
              </Link>

              <span className="text-sm text-goparty-text-secondary">
                Página {pagina} de {totalPags}
              </span>

              <Link
                href={buildUrl(params, pagina + 1)}
                aria-disabled={pagina >= totalPags}
                className={`px-4 py-2 text-sm font-semibold rounded-[10px] border transition-colors ${
                  pagina >= totalPags
                    ? "opacity-40 pointer-events-none border-goparty-border text-goparty-text-secondary"
                    : "border-goparty-border text-goparty-midnight hover:bg-goparty-muted"
                }`}
              >
                Siguiente →
              </Link>
            </nav>
          )}
        </>
      )}
    </section>
  )
}

// ── Skeleton ────────────────────────────────────────────────────────────────────

export function SalonesResultadosSkeleton() {
  return (
    <section>
      <div className="h-4 w-36 bg-goparty-muted rounded animate-pulse mb-5" />
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
        {Array.from({ length: 6 }).map((_, i) => (
          <SalonCardSkeleton key={i} />
        ))}
      </div>
    </section>
  )
}
