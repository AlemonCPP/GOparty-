import { notFound } from "next/navigation"
import Link from "next/link"
import { Star, Users, MapPin, CheckCircle2, ChevronRight, CalendarDays, MessageCircle } from "lucide-react"
import { formatDistanceToNow } from "date-fns"
import { es } from "date-fns/locale"
import { createClient } from "@/lib/supabase/server"
import { GaleriaFotos } from "@/components/salones/GaleriaFotos"
import { SalonMap } from "@/components/maps/SalonMap"

// ── Tipos locales ──────────────────────────────────────────────────────────────

type Foto = { url: string; orden: number }

type SalonRaw = {
  id: string
  nombre: string
  slug: string | null
  descripcion: string | null
  precio_base: number
  capacidad_maxima: number
  ciudad: string | null
  colonia: string | null
  direccion: string | null
  lat: number | null
  lng: number | null
  verificado: boolean
  calificacion_promedio: number | null
  num_resenas: number
  fotos_salon: Foto[]
  salon_servicios: { servicios: { nombre: string } | null }[]
  salon_tipos_evento: { tipos_evento: { nombre: string; slug: string } | null }[]
}

type ResenaRaw = {
  calificacion: number
  comentario: string | null
  created_at: string
}

// ── Data fetching ──────────────────────────────────────────────────────────────

async function getSalon(id: string): Promise<SalonRaw | null> {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from("salones")
    .select(`
      id, nombre, slug, descripcion, precio_base, capacidad_maxima,
      ciudad, colonia, direccion, lat, lng, verificado,
      calificacion_promedio, num_resenas,
      fotos_salon(url, orden),
      salon_servicios(servicios(nombre)),
      salon_tipos_evento(tipos_evento(nombre, slug))
    `)
    .eq("id", id)
    .eq("estado", "activo")
    .single()

  if (error || !data) return null
  return data as unknown as SalonRaw
}

async function getResenas(salonId: string): Promise<ResenaRaw[]> {
  const supabase = await createClient()

  const { data } = await supabase
    .from("resenas")
    .select("calificacion, comentario, created_at")
    .eq("salon_id", salonId)
    .order("created_at", { ascending: false })
    .limit(6)

  return (data as unknown as ResenaRaw[]) ?? []
}

// ── Metadata ───────────────────────────────────────────────────────────────────

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const salon = await getSalon(id)

  if (!salon) return { title: "Salón no encontrado — GOparty!" }

  return {
    title: `${salon.nombre} — GOparty!`,
    description:
      salon.descripcion ??
      `Reserva ${salon.nombre} en ${salon.ciudad ?? "San Luis Potosí"}. Hasta ${salon.capacidad_maxima} personas.`,
  }
}

// ── Helpers ────────────────────────────────────────────────────────────────────

function formatMXN(amount: number) {
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    maximumFractionDigits: 0,
  }).format(amount)
}

function StarsRow({ rating, size = "sm" }: { rating: number; size?: "sm" | "md" | "lg" }) {
  const sizeClass = size === "lg" ? "h-5 w-5" : size === "md" ? "h-4 w-4" : "h-3.5 w-3.5"
  return (
    <div className="flex items-center gap-0.5" aria-label={`${rating} de 5 estrellas`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          className={`${sizeClass} ${
            n <= Math.round(rating)
              ? "fill-goparty-warning text-goparty-warning"
              : "fill-goparty-muted text-goparty-muted"
          }`}
        />
      ))}
    </div>
  )
}

// ── Page ───────────────────────────────────────────────────────────────────────

export default async function SalonDetallePage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const [salon, resenas] = await Promise.all([getSalon(id), getResenas(id)])

  if (!salon) notFound()

  // Cálculo de comisión en el servidor (NUNCA en el cliente)
  const comision = Math.ceil(salon.precio_base * 0.03)
  const total    = salon.precio_base + comision

  const ciudad    = salon.ciudad ?? "San Luis Potosí"
  const ubicacion = salon.colonia ? `${salon.colonia}, ${ciudad}` : ciudad
  const fotos     = [...salon.fotos_salon].sort((a, b) => a.orden - b.orden)

  const servicios = salon.salon_servicios
    .map((s) => s.servicios?.nombre)
    .filter(Boolean) as string[]

  const tipos = salon.salon_tipos_evento
    .map((t) => t.tipos_evento)
    .filter(Boolean) as { nombre: string; slug: string }[]

  const hasMap = salon.lat != null && salon.lng != null

  return (
    <div className="bg-white min-h-screen">
      {/* ── Breadcrumb ─────────────────────────────────────────── */}
      <div className="border-b border-goparty-border">
        <nav
          className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-3 flex items-center gap-1.5 text-xs text-goparty-text-secondary"
          aria-label="Navegación"
        >
          <Link href="/" className="hover:text-goparty-midnight transition-colors">Inicio</Link>
          <ChevronRight className="h-3 w-3 shrink-0" />
          <Link href="/salones" className="hover:text-goparty-midnight transition-colors">Salones</Link>
          <ChevronRight className="h-3 w-3 shrink-0" />
          <span className="text-goparty-midnight font-medium truncate max-w-[180px]">{salon.nombre}</span>
        </nav>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
        {/* ── Galería ─────────────────────────────────────────── */}
        <GaleriaFotos fotos={fotos} nombre={salon.nombre} />

        {/* ── Grid: contenido + card ───────────────────────────── */}
        <div className="mt-8 lg:grid lg:grid-cols-3 lg:gap-10 lg:items-start">

          {/* ── Columna principal ───────────────────────────────── */}
          <div className="lg:col-span-2 space-y-8">

            {/* Encabezado del salón */}
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-1">
                {salon.verificado && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-goparty-primary bg-blue-50 px-2.5 py-1 rounded-full">
                    <CheckCircle2 className="h-3 w-3" />
                    Verificado
                  </span>
                )}
                {tipos.slice(0, 2).map((t) => (
                  <Link
                    key={t.slug}
                    href={`/salones?tipo=${t.slug}`}
                    className="inline-block text-xs font-medium text-goparty-text-secondary bg-goparty-muted px-2.5 py-1 rounded-full hover:bg-goparty-accent-light transition-colors"
                  >
                    {t.nombre}
                  </Link>
                ))}
              </div>

              <h1 className="text-2xl sm:text-3xl font-bold text-goparty-midnight font-heading mt-1">
                {salon.nombre}
              </h1>

              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-goparty-text-secondary">
                <span className="flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 shrink-0" />
                  {ubicacion}
                </span>
                <span className="flex items-center gap-1.5">
                  <Users className="h-4 w-4 shrink-0" />
                  Hasta {salon.capacidad_maxima.toLocaleString("es-MX")} personas
                </span>
                {salon.calificacion_promedio != null && salon.num_resenas > 0 && (
                  <span className="flex items-center gap-1">
                    <Star className="h-4 w-4 fill-goparty-warning text-goparty-warning" />
                    <span className="font-semibold text-goparty-midnight">
                      {salon.calificacion_promedio.toFixed(1)}
                    </span>
                    <span>({salon.num_resenas} {salon.num_resenas === 1 ? "reseña" : "reseñas"})</span>
                  </span>
                )}
              </div>
            </div>

            <hr className="border-goparty-border" />

            {/* Descripción */}
            {salon.descripcion && (
              <>
                <div>
                  <h2 className="text-lg font-bold text-goparty-midnight mb-3 font-heading">
                    Sobre el salón
                  </h2>
                  <p className="text-sm text-goparty-text-secondary leading-relaxed whitespace-pre-line">
                    {salon.descripcion}
                  </p>
                </div>
                <hr className="border-goparty-border" />
              </>
            )}

            {/* Servicios */}
            {servicios.length > 0 && (
              <>
                <div>
                  <h2 className="text-lg font-bold text-goparty-midnight mb-4 font-heading">
                    Servicios incluidos
                  </h2>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-y-3 gap-x-4">
                    {servicios.map((nombre) => (
                      <div key={nombre} className="flex items-center gap-2 text-sm text-goparty-midnight">
                        <CheckCircle2 className="h-4 w-4 text-goparty-success shrink-0" />
                        {nombre}
                      </div>
                    ))}
                  </div>
                </div>
                <hr className="border-goparty-border" />
              </>
            )}

            {/* Dirección y mapa */}
            <div>
              <h2 className="text-lg font-bold text-goparty-midnight mb-1 font-heading">
                Ubicación
              </h2>
              {salon.direccion && (
                <p className="text-sm text-goparty-text-secondary mb-4">
                  {salon.direccion}{salon.colonia ? `, ${salon.colonia}` : ""}, {ciudad}
                </p>
              )}

              {hasMap ? (
                <SalonMap
                  lat={salon.lat!}
                  lng={salon.lng!}
                  nombre={salon.nombre}
                  containerClassName="w-full h-64 md:h-72 rounded-2xl overflow-hidden border border-goparty-border"
                />
              ) : (
                <div className="h-40 rounded-2xl bg-goparty-bg-soft border border-dashed border-goparty-border flex items-center justify-center">
                  <p className="text-sm text-goparty-text-secondary">Ubicación exacta al confirmar reserva</p>
                </div>
              )}
            </div>

            <hr className="border-goparty-border" />

            {/* Reseñas */}
            <ResenasSection
              resenas={resenas}
              calificacion={salon.calificacion_promedio}
              total={salon.num_resenas}
            />
          </div>

          {/* ── Card de reserva (sticky en desktop) ─────────────── */}
          <aside className="mt-8 lg:mt-0">
            <ReservaCard
              salonId={salon.id}
              precioBase={salon.precio_base}
              comision={comision}
              total={total}
              capacidadMaxima={salon.capacidad_maxima}
            />
          </aside>
        </div>
      </div>
    </div>
  )
}

// ── Sub-componentes del servidor ───────────────────────────────────────────────

function ReservaCard({
  salonId,
  precioBase,
  comision,
  total,
  capacidadMaxima,
}: {
  salonId: string
  precioBase: number
  comision: number
  total: number
  capacidadMaxima: number
}) {
  return (
    <div className="lg:sticky lg:top-24 bg-white rounded-2xl border border-goparty-border shadow-[0_8px_32px_rgba(43,98,239,0.08)] p-6">
      {/* Precio base */}
      <div className="mb-5">
        <span className="text-2xl font-bold text-goparty-midnight tabular-nums">
          {formatMXN(precioBase)}
        </span>
        <span className="text-sm text-goparty-text-secondary ml-1">/ evento</span>
      </div>

      {/* Info rápida */}
      <div className="flex items-center gap-2 text-sm text-goparty-text-secondary mb-5 pb-5 border-b border-goparty-border">
        <CalendarDays className="h-4 w-4 shrink-0" />
        <span>Confirma fecha al reservar</span>
      </div>

      {/* Desglose de precios */}
      <div className="space-y-2.5 text-sm pb-5 border-b border-goparty-border">
        <div className="flex items-center justify-between">
          <span className="text-goparty-text-secondary">Precio del salón</span>
          <span className="tabular-nums text-goparty-midnight">{formatMXN(precioBase)}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-goparty-text-secondary flex items-center gap-1">
            Comisión de servicio
            <span className="text-xs bg-goparty-muted text-goparty-text-secondary px-1.5 py-0.5 rounded-full">
              3%
            </span>
          </span>
          <span className="tabular-nums text-goparty-midnight">{formatMXN(comision)}</span>
        </div>
      </div>

      <div className="flex items-center justify-between text-sm font-bold text-goparty-midnight mt-4 mb-5">
        <span>Total estimado</span>
        <span className="tabular-nums text-base">{formatMXN(total)}</span>
      </div>

      {/* CTAs */}
      <div className="space-y-3">
        <Link
          href={`/salones/${salonId}/reservar`}
          className="flex items-center justify-center w-full px-4 py-3 text-sm font-semibold text-white bg-goparty-primary hover:bg-goparty-primary-dark rounded-[10px] transition-colors"
        >
          Reservar ahora
        </Link>
        <Link
          href="/mensajes"
          className="flex items-center justify-center gap-2 w-full px-4 py-2.5 text-sm font-semibold text-goparty-midnight border border-goparty-border rounded-[10px] hover:bg-goparty-muted transition-colors"
        >
          <MessageCircle className="h-4 w-4" />
          Contactar al anfitrión
        </Link>
      </div>

      <p className="mt-4 text-xs text-center text-goparty-text-secondary">
        No se realiza ningún cargo hasta confirmar
      </p>
    </div>
  )
}

function ResenasSection({
  resenas,
  calificacion,
  total,
}: {
  resenas: ResenaRaw[]
  calificacion: number | null
  total: number
}) {
  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <h2 className="text-lg font-bold text-goparty-midnight font-heading">Reseñas</h2>
        {calificacion != null && total > 0 && (
          <div className="flex items-center gap-2">
            <StarsRow rating={calificacion} size="md" />
            <span className="text-sm font-semibold text-goparty-midnight">
              {calificacion.toFixed(1)}
            </span>
            <span className="text-sm text-goparty-text-secondary">
              ({total} {total === 1 ? "reseña" : "reseñas"})
            </span>
          </div>
        )}
      </div>

      {resenas.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-goparty-border bg-goparty-bg-soft px-6 py-10 text-center">
          <div className="flex justify-center gap-0.5 mb-3">
            {[1, 2, 3, 4, 5].map((n) => (
              <Star key={n} className="h-5 w-5 fill-goparty-muted text-goparty-muted" />
            ))}
          </div>
          <p className="text-sm font-medium text-goparty-midnight">
            Sé el primero en reseñar este salón
          </p>
          <p className="text-xs text-goparty-text-secondary mt-1">
            Reserva, celebra y comparte tu experiencia
          </p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-5">
          {resenas.map((r, i) => (
            <ResenaCard key={i} resena={r} />
          ))}
        </div>
      )}
    </div>
  )
}

function ResenaCard({ resena }: { resena: ResenaRaw }) {
  const fechaRelativa = formatDistanceToNow(new Date(resena.created_at), {
    locale: es,
    addSuffix: true,
  })

  return (
    <div className="bg-goparty-bg-soft rounded-2xl p-4">
      <div className="flex items-center justify-between mb-2">
        <StarsRow rating={resena.calificacion} size="sm" />
        <span className="text-xs text-goparty-text-secondary">{fechaRelativa}</span>
      </div>
      {resena.comentario && (
        <p className="text-sm text-goparty-midnight leading-relaxed line-clamp-4">
          {resena.comentario}
        </p>
      )}
      <p className="mt-2 text-xs text-goparty-text-secondary flex items-center gap-1">
        <CheckCircle2 className="h-3 w-3 text-goparty-success" />
        Reseña verificada
      </p>
    </div>
  )
}
