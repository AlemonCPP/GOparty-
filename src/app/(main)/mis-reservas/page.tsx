import { Suspense } from "react"
import Link from "next/link"
import Image from "next/image"
import { redirect } from "next/navigation"
import { format, isPast, startOfDay } from "date-fns"
import { es } from "date-fns/locale"
import { CalendarDays, ChevronRight, Building2 } from "lucide-react"
import { createClient } from "@/lib/supabase/server"
import { ReservasFiltros } from "@/components/propietario/ReservasFiltros"

export const metadata = {
  title: "Mis reservas — GOparty!",
}

// ── Tipos ──────────────────────────────────────────────────────────────────────

type EstadoReserva =
  | "pendiente_pago"
  | "confirmada"
  | "completada"
  | "cancelada"
  | "reembolsada"

type MiReservaRow = {
  id: string
  codigo: string
  fecha_evento: string
  estado: EstadoReserva
  precio_total: number | null
  salones: {
    nombre: string
    fotos_salon: { url: string; orden: number }[]
  } | null
}

type PageParams = { estado?: string; pagina?: string }

const POR_PAGINA = 12

// ── Helpers ────────────────────────────────────────────────────────────────────

function formatMXN(n: number) {
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    maximumFractionDigits: 0,
  }).format(n)
}

const ESTADO_META: Record<EstadoReserva, { label: string; className: string }> = {
  pendiente_pago: { label: "Pendiente de pago", className: "bg-amber-50 text-amber-700 border border-amber-200"       },
  confirmada:     { label: "Confirmada",         className: "bg-emerald-50 text-emerald-700 border border-emerald-200" },
  completada:     { label: "Completada",         className: "bg-slate-100 text-slate-600 border border-slate-200"     },
  cancelada:      { label: "Cancelada",          className: "bg-red-50 text-red-700 border border-red-200"             },
  reembolsada:    { label: "Reembolsada",        className: "bg-purple-50 text-purple-700 border border-purple-200"   },
}

function EstadoBadge({ estado }: { estado: EstadoReserva }) {
  const { label, className } = ESTADO_META[estado] ?? ESTADO_META.pendiente_pago
  return (
    <span className={`inline-block text-xs font-semibold px-2.5 py-1 rounded-full ${className}`}>
      {label}
    </span>
  )
}

function buildUrl(params: PageParams, nuevaPagina: number) {
  const p = new URLSearchParams()
  if (params.estado) p.set("estado", params.estado)
  if (nuevaPagina > 1) p.set("pagina", String(nuevaPagina))
  const qs = p.toString()
  return `/mis-reservas${qs ? `?${qs}` : ""}`
}

// ── Page ───────────────────────────────────────────────────────────────────────

export default async function MisReservasPage({
  searchParams,
}: {
  searchParams: Promise<PageParams>
}) {
  const params   = await searchParams
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect("/login?next=/mis-reservas")

  const pagina = Math.max(1, parseInt(params.pagina ?? "1", 10))
  const offset = (pagina - 1) * POR_PAGINA

  let query = supabase
    .from("reservas")
    .select(
      `id, codigo, fecha_evento, estado, precio_total,
       salones!salon_id(nombre, fotos_salon(url, orden))`,
      { count: "exact" }
    )
    .eq("cliente_id", user.id)
    .order("fecha_evento", { ascending: false })

  if (params.estado) query = query.eq("estado", params.estado)

  query = query.range(offset, offset + POR_PAGINA - 1)

  const { data, count } = await query
  const reservas   = (data as unknown as MiReservaRow[]) ?? []
  const total      = count ?? 0
  const totalPags  = Math.ceil(total / POR_PAGINA)

  const hoy = startOfDay(new Date())

  // Separar próximas vs pasadas (solo si no hay filtro de estado activo)
  const sinFiltroEstado = !params.estado
  const proximas = sinFiltroEstado
    ? reservas.filter(
        (r) =>
          !isPast(new Date(r.fecha_evento + "T23:59:59")) &&
          r.estado !== "cancelada" &&
          r.estado !== "reembolsada"
      )
    : []
  const resto = sinFiltroEstado ? reservas.filter((r) => !proximas.includes(r)) : reservas

  return (
    <div className="bg-goparty-bg-soft min-h-screen">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-8">
        <div className="space-y-7">

          {/* Encabezado */}
          <div>
            <h1 className="text-2xl font-bold text-goparty-midnight font-heading">
              Mis reservas
            </h1>
            <p className="text-sm text-goparty-text-secondary mt-0.5">
              {total === 0
                ? "Aún no tienes reservas"
                : `${total} ${total === 1 ? "reserva" : "reservas"}`}
            </p>
          </div>

          {/* Filtros */}
          {total > 0 || params.estado ? (
            <Suspense fallback={null}>
              <ReservasFiltros salones={[]} />
            </Suspense>
          ) : null}

          {/* Contenido */}
          {reservas.length === 0 ? (
            <EmptyState hayFiltro={!!params.estado} />
          ) : sinFiltroEstado ? (
            <>
              {proximas.length > 0 && (
                <ReservaGroup titulo="Próximas" reservas={proximas} hoy={hoy} />
              )}
              {resto.length > 0 && (
                <ReservaGroup
                  titulo={proximas.length > 0 ? "Anteriores y canceladas" : "Tus reservas"}
                  reservas={resto}
                  hoy={hoy}
                  muted
                />
              )}
            </>
          ) : (
            <ReservaGroup titulo="" reservas={resto} hoy={hoy} />
          )}

          {/* Paginación */}
          {totalPags > 1 && (
            <nav className="flex items-center justify-center gap-3" aria-label="Paginación">
              <Link
                href={buildUrl(params, pagina - 1)}
                aria-disabled={pagina <= 1}
                className={`px-4 py-2 text-sm font-semibold rounded-[10px] border transition-colors ${
                  pagina <= 1
                    ? "opacity-40 pointer-events-none border-goparty-border text-goparty-text-secondary"
                    : "bg-white border-goparty-border text-goparty-midnight hover:bg-goparty-muted"
                }`}
              >
                ← Anterior
              </Link>
              <span className="text-sm text-goparty-text-secondary">
                {pagina} / {totalPags}
              </span>
              <Link
                href={buildUrl(params, pagina + 1)}
                aria-disabled={pagina >= totalPags}
                className={`px-4 py-2 text-sm font-semibold rounded-[10px] border transition-colors ${
                  pagina >= totalPags
                    ? "opacity-40 pointer-events-none border-goparty-border text-goparty-text-secondary"
                    : "bg-white border-goparty-border text-goparty-midnight hover:bg-goparty-muted"
                }`}
              >
                Siguiente →
              </Link>
            </nav>
          )}
        </div>
      </div>
    </div>
  )
}

// ── Subcomponentes ─────────────────────────────────────────────────────────────

function ReservaGroup({
  titulo,
  reservas,
  hoy,
  muted,
}: {
  titulo: string
  reservas: MiReservaRow[]
  hoy: Date
  muted?: boolean
}) {
  return (
    <section className="space-y-3">
      {titulo && (
        <h2
          className={`text-xs font-bold uppercase tracking-wider ${
            muted ? "text-goparty-text-secondary" : "text-goparty-midnight"
          }`}
        >
          {titulo}
        </h2>
      )}
      <div className="space-y-3">
        {reservas.map((r) => (
          <ReservaCard key={r.id} reserva={r} muted={muted} />
        ))}
      </div>
    </section>
  )
}

function ReservaCard({
  reserva: r,
  muted,
}: {
  reserva: MiReservaRow
  muted?: boolean
}) {
  const fotos = [...(r.salones?.fotos_salon ?? [])].sort((a, b) => a.orden - b.orden)
  const fotoUrl = fotos[0]?.url ?? null

  return (
    <Link
      href={`/mis-reservas/${r.id}`}
      className={`flex items-center gap-4 bg-white rounded-2xl border p-4 hover:shadow-[0_4px_16px_rgba(43,98,239,0.07)] transition-all ${
        muted ? "border-goparty-border opacity-75 hover:opacity-100" : "border-goparty-border"
      }`}
    >
      {/* Thumbnail */}
      <div className="relative w-20 h-16 rounded-xl overflow-hidden shrink-0 bg-goparty-bg-soft">
        {fotoUrl ? (
          <Image
            src={fotoUrl}
            alt={r.salones?.nombre ?? "Salón"}
            fill
            sizes="80px"
            className="object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Building2 className="h-5 w-5 text-goparty-text-secondary" />
          </div>
        )}
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-bold text-goparty-midnight truncate">
          {r.salones?.nombre ?? "Salón"}
        </p>
        <div className="mt-1 flex items-center gap-3 flex-wrap">
          <span className="flex items-center gap-1.5 text-xs text-goparty-text-secondary">
            <CalendarDays className="h-3 w-3 shrink-0" />
            {format(new Date(r.fecha_evento), "d 'de' MMM yyyy", { locale: es })}
          </span>
          {r.precio_total != null && (
            <span className="text-xs font-semibold text-goparty-midnight tabular-nums">
              {formatMXN(r.precio_total)}
            </span>
          )}
        </div>
        <div className="mt-2">
          <EstadoBadge estado={r.estado} />
        </div>
      </div>

      {/* Chevron */}
      <ChevronRight className="h-4 w-4 text-goparty-text-secondary shrink-0" />
    </Link>
  )
}

function EmptyState({ hayFiltro }: { hayFiltro: boolean }) {
  return (
    <div className="bg-white rounded-2xl border border-dashed border-goparty-border px-8 py-16 text-center">
      <CalendarDays className="h-12 w-12 text-goparty-muted mx-auto mb-4" />
      <p className="text-base font-bold text-goparty-midnight">
        {hayFiltro ? "Sin reservas con ese filtro" : "Aún no tienes reservas"}
      </p>
      <p className="text-sm text-goparty-text-secondary mt-1 mb-5">
        {hayFiltro
          ? "Prueba con otro estado o quita el filtro"
          : "Explora los salones disponibles y reserva el espacio perfecto"}
      </p>
      <Link
        href={hayFiltro ? "/mis-reservas" : "/salones"}
        className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-goparty-primary hover:bg-goparty-primary-dark rounded-[10px] transition-colors"
      >
        {hayFiltro ? "Ver todas mis reservas" : "Explorar salones"}
      </Link>
    </div>
  )
}
