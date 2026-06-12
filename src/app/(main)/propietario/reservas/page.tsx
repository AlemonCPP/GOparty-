import { Suspense } from "react"
import Link from "next/link"
import { redirect } from "next/navigation"
import { format } from "date-fns"
import { es } from "date-fns/locale"
import { CalendarDays, ChevronRight } from "lucide-react"
import { createClient } from "@/lib/supabase/server"
import { ReservasFiltros } from "@/components/propietario/ReservasFiltros"

export const metadata = {
  title: "Reservas — GOparty! Propietario",
}

// ── Tipos ──────────────────────────────────────────────────────────────────────

type EstadoReserva =
  | "pendiente_pago"
  | "confirmada"
  | "completada"
  | "cancelada"
  | "reembolsada"

type ReservaRow = {
  id: string
  codigo: string
  fecha_evento: string
  estado: EstadoReserva
  precio_total: number | null
  created_at: string
  salon_id: string
  salones: { nombre: string } | null
  profiles: { nombre: string } | null
}

type SalonOption = { id: string; nombre: string }

type PageParams = {
  estado?:  string
  salon?:   string
  pagina?:  string
}

const POR_PAGINA = 15

// ── Helpers ────────────────────────────────────────────────────────────────────

function formatMXN(n: number) {
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    maximumFractionDigits: 0,
  }).format(n)
}

const ESTADO_META: Record<
  EstadoReserva,
  { label: string; className: string }
> = {
  pendiente_pago: { label: "Pendiente pago",  className: "bg-amber-50 text-amber-700 border border-amber-200"   },
  confirmada:     { label: "Confirmada",       className: "bg-emerald-50 text-emerald-700 border border-emerald-200" },
  completada:     { label: "Completada",       className: "bg-slate-100 text-slate-600 border border-slate-200" },
  cancelada:      { label: "Cancelada",        className: "bg-red-50 text-red-700 border border-red-200"         },
  reembolsada:    { label: "Reembolsada",      className: "bg-purple-50 text-purple-700 border border-purple-200" },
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
  if (params.salon)  p.set("salon",  params.salon)
  if (nuevaPagina > 1) p.set("pagina", String(nuevaPagina))
  const qs = p.toString()
  return `/propietario/reservas${qs ? `?${qs}` : ""}`
}

// ── Page ───────────────────────────────────────────────────────────────────────

export default async function PropietarioReservasPage({
  searchParams,
}: {
  searchParams: Promise<PageParams>
}) {
  const params  = await searchParams
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect("/login?next=/propietario/reservas")

  // Salones del propietario
  const { data: salonesRaw } = await supabase
    .from("salones")
    .select("id, nombre")
    .eq("propietario_id", user.id)
    .order("nombre")

  const salones  = (salonesRaw as unknown as SalonOption[]) ?? []
  const salonIds = salones.map((s) => s.id)

  const pagina  = Math.max(1, parseInt(params.pagina ?? "1", 10))
  const offset  = (pagina - 1) * POR_PAGINA

  let reservas: ReservaRow[] = []
  let total = 0

  if (salonIds.length > 0) {
    let query = supabase
      .from("reservas")
      .select(
        `id, codigo, fecha_evento, estado, precio_total, created_at, salon_id,
         salones!salon_id(nombre),
         profiles!cliente_id(nombre)`,
        { count: "exact" }
      )
      .in("salon_id", salonIds)
      .order("created_at", { ascending: false })

    if (params.estado) query = query.eq("estado", params.estado)
    if (params.salon)  query = query.eq("salon_id", params.salon)

    query = query.range(offset, offset + POR_PAGINA - 1)

    const { data, count } = await query
    reservas = (data as unknown as ReservaRow[]) ?? []
    total    = count ?? 0
  }

  const totalPags = Math.ceil(total / POR_PAGINA)

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div>
        <h1 className="text-2xl font-bold text-goparty-midnight font-heading">Reservas</h1>
        <p className="text-sm text-goparty-text-secondary mt-0.5">
          {salonIds.length === 0
            ? "Agrega un salón para empezar a recibir reservas"
            : `${total.toLocaleString("es-MX")} ${total === 1 ? "reserva" : "reservas"}`}
        </p>
      </div>

      {/* Filtros */}
      {salonIds.length > 0 && (
        <Suspense fallback={null}>
          <ReservasFiltros salones={salones} />
        </Suspense>
      )}

      {/* Tabla */}
      {salonIds.length === 0 ? (
        <EmptyState tipo="sin-salones" />
      ) : reservas.length === 0 ? (
        <EmptyState tipo="sin-resultados" hayFiltros={!!(params.estado || params.salon)} />
      ) : (
        <>
          {/* Desktop */}
          <div className="hidden sm:block bg-white rounded-2xl border border-goparty-border overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-goparty-border bg-goparty-bg-soft">
                  {["Código", "Salón", "Cliente", "Fecha evento", "Estado", "Total", ""].map(
                    (h) => (
                      <th
                        key={h}
                        className="text-left text-xs font-semibold text-goparty-text-secondary px-4 py-3"
                      >
                        {h}
                      </th>
                    )
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-goparty-border">
                {reservas.map((r) => (
                  <tr key={r.id} className="hover:bg-goparty-bg-soft transition-colors">
                    <td className="px-4 py-3.5">
                      <span className="font-mono text-xs font-bold text-goparty-primary">
                        {r.codigo}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-goparty-midnight max-w-[140px] truncate">
                      {r.salones?.nombre ?? "—"}
                    </td>
                    <td className="px-4 py-3.5 text-goparty-text-secondary max-w-[120px] truncate">
                      {r.profiles?.nombre ?? "—"}
                    </td>
                    <td className="px-4 py-3.5 text-goparty-text-secondary whitespace-nowrap">
                      {format(new Date(r.fecha_evento), "d MMM yyyy", { locale: es })}
                    </td>
                    <td className="px-4 py-3.5">
                      <EstadoBadge estado={r.estado} />
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-goparty-midnight tabular-nums">
                      {r.precio_total != null ? formatMXN(r.precio_total) : "—"}
                    </td>
                    <td className="px-4 py-3.5">
                      <Link
                        href={`/propietario/reservas/${r.id}`}
                        className="text-xs font-semibold text-goparty-primary hover:underline whitespace-nowrap"
                      >
                        Ver detalle
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Móvil: lista de tarjetas */}
          <div className="sm:hidden space-y-3">
            {reservas.map((r) => (
              <Link
                key={r.id}
                href={`/propietario/reservas/${r.id}`}
                className="flex items-start justify-between bg-white rounded-2xl border border-goparty-border p-4 hover:shadow-[0_4px_16px_rgba(43,98,239,0.06)] transition-shadow"
              >
                <div className="min-w-0">
                  <span className="font-mono text-xs font-bold text-goparty-primary">{r.codigo}</span>
                  <p className="text-sm font-semibold text-goparty-midnight mt-0.5 truncate">
                    {r.salones?.nombre ?? "—"}
                  </p>
                  <p className="text-xs text-goparty-text-secondary mt-0.5">
                    {r.profiles?.nombre ?? "Cliente"} ·{" "}
                    {format(new Date(r.fecha_evento), "d MMM yyyy", { locale: es })}
                  </p>
                </div>
                <div className="ml-3 text-right shrink-0">
                  <EstadoBadge estado={r.estado} />
                  {r.precio_total != null && (
                    <p className="text-xs font-bold text-goparty-midnight tabular-nums mt-1.5">
                      {formatMXN(r.precio_total)}
                    </p>
                  )}
                </div>
              </Link>
            ))}
          </div>

          {/* Paginación */}
          {totalPags > 1 && (
            <nav className="flex items-center justify-center gap-3" aria-label="Paginación">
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
    </div>
  )
}

// ── Subcomponentes ─────────────────────────────────────────────────────────────

function EmptyState({
  tipo,
  hayFiltros,
}: {
  tipo: "sin-salones" | "sin-resultados"
  hayFiltros?: boolean
}) {
  return (
    <div className="bg-white rounded-2xl border border-dashed border-goparty-border px-8 py-16 text-center">
      <CalendarDays className="h-12 w-12 text-goparty-muted mx-auto mb-4" />
      {tipo === "sin-salones" ? (
        <>
          <p className="text-base font-bold text-goparty-midnight">Sin salones publicados</p>
          <p className="text-sm text-goparty-text-secondary mt-1">
            Agrega un salón para empezar a recibir reservas
          </p>
          <Link
            href="/propietario/salones/nuevo"
            className="mt-5 inline-block text-sm font-semibold text-goparty-primary hover:underline"
          >
            Agregar salón →
          </Link>
        </>
      ) : (
        <>
          <p className="text-base font-bold text-goparty-midnight">Sin reservas</p>
          <p className="text-sm text-goparty-text-secondary mt-1">
            {hayFiltros
              ? "No hay reservas con esos filtros"
              : "Aún no has recibido reservas"}
          </p>
          {hayFiltros && (
            <Link
              href="/propietario/reservas"
              className="mt-4 inline-block text-sm font-semibold text-goparty-primary hover:underline"
            >
              Limpiar filtros
            </Link>
          )}
        </>
      )}
    </div>
  )
}
