import { notFound, redirect } from "next/navigation"
import Link from "next/link"
import { format } from "date-fns"
import { es } from "date-fns/locale"
import {
  ChevronRight,
  Calendar,
  Building2,
  User,
  CreditCard,
  MessageCircle,
  CheckCircle2,
  XCircle,
  Clock,
  AlertCircle,
  Receipt,
} from "lucide-react"
import { createClient } from "@/lib/supabase/server"
import { confirmarReserva, cancelarReserva, marcarCompletada } from "../actions"

// ── Tipos ──────────────────────────────────────────────────────────────────────

type EstadoReserva =
  | "pendiente_pago"
  | "confirmada"
  | "completada"
  | "cancelada"
  | "reembolsada"

type ReservaDetalle = {
  id: string
  codigo: string
  fecha_evento: string
  estado: EstadoReserva
  precio_total: number | null
  created_at: string
  salon_id: string
  salones: { nombre: string; direccion: string | null; ciudad: string | null } | null
  profiles: { nombre: string | null } | null
}

type Pago = {
  id: string
  tipo: "anticipo" | "finiquito" | "reembolso"
  monto: number
  estado: string
  created_at: string
}

// ── Helpers UI ─────────────────────────────────────────────────────────────────

function formatMXN(n: number) {
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    maximumFractionDigits: 0,
  }).format(n)
}

const ESTADO_META: Record<
  EstadoReserva,
  { label: string; className: string; Icon: React.ElementType }
> = {
  pendiente_pago: { label: "Pendiente de pago", className: "bg-amber-50 text-amber-700 border border-amber-200",     Icon: Clock          },
  confirmada:     { label: "Confirmada",         className: "bg-emerald-50 text-emerald-700 border border-emerald-200", Icon: CheckCircle2   },
  completada:     { label: "Completada",         className: "bg-slate-100 text-slate-600 border border-slate-200",     Icon: CheckCircle2   },
  cancelada:      { label: "Cancelada",          className: "bg-red-50 text-red-700 border border-red-200",             Icon: XCircle        },
  reembolsada:    { label: "Reembolsada",        className: "bg-purple-50 text-purple-700 border border-purple-200",   Icon: AlertCircle    },
}

function EstadoBadge({ estado }: { estado: EstadoReserva }) {
  const { label, className, Icon } = ESTADO_META[estado] ?? ESTADO_META.pendiente_pago
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-sm font-semibold px-3 py-1.5 rounded-full ${className}`}
    >
      <Icon className="h-4 w-4 shrink-0" />
      {label}
    </span>
  )
}

// ── generateMetadata ───────────────────────────────────────────────────────────

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()
  const { data } = await supabase
    .from("reservas")
    .select("codigo")
    .eq("id", id)
    .single()

  const codigo = (data as unknown as { codigo: string } | null)?.codigo
  return {
    title: codigo ? `Reserva ${codigo} — GOparty!` : "Detalle de reserva — GOparty!",
  }
}

// ── Page ───────────────────────────────────────────────────────────────────────

export default async function ReservaDetallePage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect(`/login?next=/propietario/reservas/${id}`)

  // Salones del propietario para validar acceso
  const { data: salonesRaw } = await supabase
    .from("salones")
    .select("id")
    .eq("propietario_id", user.id)

  const salonIds = ((salonesRaw as unknown as { id: string }[]) ?? []).map((s) => s.id)
  if (salonIds.length === 0) notFound()

  // Fetch reserva + pagos en paralelo
  const [{ data: reservaRaw }, { data: pagosRaw }] = await Promise.all([
    supabase
      .from("reservas")
      .select(
        `id, codigo, fecha_evento, estado, precio_total, created_at, salon_id,
         salones!salon_id(nombre, direccion, ciudad),
         profiles!cliente_id(nombre)`
      )
      .eq("id", id)
      .in("salon_id", salonIds)
      .single(),
    supabase
      .from("pagos")
      .select("id, tipo, monto, estado, created_at")
      .eq("reserva_id", id)
      .order("created_at", { ascending: true }),
  ])

  const reserva = reservaRaw as unknown as ReservaDetalle | null
  if (!reserva) notFound()

  const pagos = (pagosRaw as unknown as Pago[]) ?? []
  const totalPagado = pagos
    .filter((p) => p.estado === "completado" && p.tipo !== "reembolso")
    .reduce((sum, p) => sum + p.monto, 0)

  const puedeConfirmar  = reserva.estado === "pendiente_pago"
  const puedeCancelar   = reserva.estado === "pendiente_pago" || reserva.estado === "confirmada"
  const puedeCompletar  = reserva.estado === "confirmada"
  const tieneChat       = reserva.estado === "confirmada" || reserva.estado === "completada"

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5 text-xs text-goparty-text-secondary">
        <Link href="/propietario/reservas" className="hover:text-goparty-midnight transition-colors">
          Reservas
        </Link>
        <ChevronRight className="h-3 w-3 shrink-0" />
        <span className="font-mono text-goparty-midnight font-semibold">{reserva.codigo}</span>
      </nav>

      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-goparty-midnight font-heading font-mono">
            {reserva.codigo}
          </h1>
          <p className="text-xs text-goparty-text-secondary mt-1">
            Recibida el{" "}
            {format(new Date(reserva.created_at), "d 'de' MMMM 'de' yyyy", { locale: es })}
          </p>
        </div>
        <EstadoBadge estado={reserva.estado} />
      </div>

      <div className="grid lg:grid-cols-3 gap-5">
        {/* ── Columna principal ────────────────────────────────── */}
        <div className="lg:col-span-2 space-y-5">

          {/* Detalles de la reserva */}
          <div className="bg-white rounded-2xl border border-goparty-border p-5">
            <h2 className="text-sm font-bold text-goparty-midnight mb-4">Detalles</h2>
            <dl className="space-y-3">
              <DetailRow
                icon={Calendar}
                label="Fecha del evento"
                value={format(new Date(reserva.fecha_evento), "EEEE d 'de' MMMM 'de' yyyy", {
                  locale: es,
                })}
              />
              <DetailRow
                icon={Building2}
                label="Salón"
                value={reserva.salones?.nombre ?? "—"}
                sub={
                  reserva.salones?.direccion
                    ? `${reserva.salones.direccion}${reserva.salones.ciudad ? `, ${reserva.salones.ciudad}` : ""}`
                    : undefined
                }
              />
              <DetailRow
                icon={User}
                label="Cliente"
                value={reserva.profiles?.nombre ?? "Sin nombre"}
              />
              {reserva.precio_total != null && (
                <DetailRow
                  icon={CreditCard}
                  label="Total de la reserva"
                  value={formatMXN(reserva.precio_total)}
                />
              )}
            </dl>
          </div>

          {/* Historial de pagos */}
          <div className="bg-white rounded-2xl border border-goparty-border overflow-hidden">
            <div className="px-5 py-4 border-b border-goparty-border flex items-center gap-2">
              <Receipt className="h-4 w-4 text-goparty-text-secondary" />
              <h2 className="text-sm font-bold text-goparty-midnight">Pagos</h2>
            </div>

            {pagos.length === 0 ? (
              <div className="px-5 py-8 text-center">
                <p className="text-sm text-goparty-text-secondary">Sin pagos registrados</p>
              </div>
            ) : (
              <>
                <div className="divide-y divide-goparty-border">
                  {pagos.map((pago) => (
                    <div key={pago.id} className="flex items-center justify-between px-5 py-3.5">
                      <div>
                        <p className="text-sm font-medium text-goparty-midnight capitalize">
                          {pago.tipo}
                        </p>
                        <p className="text-xs text-goparty-text-secondary mt-0.5">
                          {format(new Date(pago.created_at), "d MMM yyyy", { locale: es })}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-bold text-goparty-midnight tabular-nums">
                          {formatMXN(pago.monto)}
                        </p>
                        <span
                          className={`text-xs font-medium ${
                            pago.estado === "completado"
                              ? "text-emerald-600"
                              : "text-amber-600"
                          }`}
                        >
                          {pago.estado}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
                {totalPagado > 0 && (
                  <div className="px-5 py-3 bg-goparty-bg-soft flex items-center justify-between border-t border-goparty-border">
                    <span className="text-xs font-semibold text-goparty-text-secondary">
                      Total pagado
                    </span>
                    <span className="text-sm font-bold text-goparty-midnight tabular-nums">
                      {formatMXN(totalPagado)}
                    </span>
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* ── Acciones ─────────────────────────────────────────── */}
        <aside className="space-y-4">
          <div className="lg:sticky lg:top-24 space-y-4">

            {/* Botones de acción */}
            {(puedeConfirmar || puedeCancelar || puedeCompletar || tieneChat) && (
              <div className="bg-white rounded-2xl border border-goparty-border p-5">
                <h2 className="text-sm font-bold text-goparty-midnight mb-4">Acciones</h2>
                <div className="space-y-2.5">

                  {puedeConfirmar && (
                    <form action={confirmarReserva}>
                      <input type="hidden" name="id" value={reserva.id} />
                      <button
                        type="submit"
                        className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-[10px] transition-colors"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        Confirmar reserva
                      </button>
                    </form>
                  )}

                  {puedeCompletar && (
                    <form action={marcarCompletada}>
                      <input type="hidden" name="id" value={reserva.id} />
                      <button
                        type="submit"
                        className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-goparty-primary border border-goparty-primary hover:bg-goparty-primary hover:text-white rounded-[10px] transition-colors"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        Marcar como completada
                      </button>
                    </form>
                  )}

                  {tieneChat && (
                    <Link
                      href="/mensajes"
                      className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-goparty-midnight border border-goparty-border hover:bg-goparty-muted rounded-[10px] transition-colors"
                    >
                      <MessageCircle className="h-4 w-4" />
                      Ver conversación
                    </Link>
                  )}

                  {puedeCancelar && (
                    <form action={cancelarReserva}>
                      <input type="hidden" name="id" value={reserva.id} />
                      <button
                        type="submit"
                        className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-red-600 border border-red-200 hover:bg-red-50 rounded-[10px] transition-colors"
                      >
                        <XCircle className="h-4 w-4" />
                        Cancelar reserva
                      </button>
                    </form>
                  )}
                </div>
              </div>
            )}

            {/* Ver el salón */}
            <div className="bg-white rounded-2xl border border-goparty-border p-5">
              <h2 className="text-sm font-bold text-goparty-midnight mb-3">Salón</h2>
              <p className="text-sm text-goparty-midnight font-medium">
                {reserva.salones?.nombre ?? "—"}
              </p>
              {reserva.salones?.ciudad && (
                <p className="text-xs text-goparty-text-secondary mt-0.5">
                  {reserva.salones.ciudad}
                </p>
              )}
              <Link
                href={`/propietario/salones/${reserva.salon_id}`}
                className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-goparty-primary hover:underline"
              >
                Gestionar salón
                <ChevronRight className="h-3 w-3" />
              </Link>
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}

// ── Subcomponentes ─────────────────────────────────────────────────────────────

function DetailRow({
  icon: Icon,
  label,
  value,
  sub,
}: {
  icon: React.ElementType
  label: string
  value: string
  sub?: string
}) {
  return (
    <div className="flex items-start gap-3">
      <div className="mt-0.5 bg-goparty-bg-soft rounded-lg p-1.5 shrink-0">
        <Icon className="h-3.5 w-3.5 text-goparty-text-secondary" />
      </div>
      <div>
        <p className="text-xs text-goparty-text-secondary">{label}</p>
        <p className="text-sm font-medium text-goparty-midnight capitalize-first">{value}</p>
        {sub && <p className="text-xs text-goparty-text-secondary mt-0.5">{sub}</p>}
      </div>
    </div>
  )
}
