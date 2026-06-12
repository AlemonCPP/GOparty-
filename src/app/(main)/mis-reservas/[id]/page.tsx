import { notFound, redirect } from "next/navigation"
import Link from "next/link"
import Image from "next/image"
import { format } from "date-fns"
import { es } from "date-fns/locale"
import {
  ChevronRight,
  Calendar,
  Building2,
  CreditCard,
  MessageCircle,
  CheckCircle2,
  XCircle,
  Clock,
  AlertCircle,
  Star,
  MapPin,
  Receipt,
} from "lucide-react"
import { createClient } from "@/lib/supabase/server"
import { cancelarMiReserva } from "../actions"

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
  salones: {
    id: string
    nombre: string
    direccion: string | null
    ciudad: string | null
    fotos_salon: { url: string; orden: number }[]
  } | null
}

type Pago = {
  id: string
  tipo: "anticipo" | "finiquito" | "reembolso"
  monto: number
  estado: string
  created_at: string
}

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
  { label: string; className: string; Icon: React.ElementType; desc: string }
> = {
  pendiente_pago: {
    label:     "Pendiente de pago",
    className: "bg-amber-50 text-amber-800 border border-amber-200",
    Icon:      Clock,
    desc:      "Tu reserva está pendiente. Completa el pago para confirmarla.",
  },
  confirmada: {
    label:     "Confirmada",
    className: "bg-emerald-50 text-emerald-800 border border-emerald-200",
    Icon:      CheckCircle2,
    desc:      "¡Reserva confirmada! Ya puedes coordinar los detalles con el anfitrión.",
  },
  completada: {
    label:     "Completada",
    className: "bg-slate-100 text-slate-700 border border-slate-200",
    Icon:      CheckCircle2,
    desc:      "El evento ya se realizó. ¡Gracias por usar GOparty!",
  },
  cancelada: {
    label:     "Cancelada",
    className: "bg-red-50 text-red-800 border border-red-200",
    Icon:      XCircle,
    desc:      "Esta reserva fue cancelada.",
  },
  reembolsada: {
    label:     "Reembolsada",
    className: "bg-purple-50 text-purple-800 border border-purple-200",
    Icon:      AlertCircle,
    desc:      "Se procesó el reembolso de esta reserva.",
  },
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
    title: codigo ? `Reserva ${codigo} — GOparty!` : "Mi reserva — GOparty!",
  }
}

// ── Page ───────────────────────────────────────────────────────────────────────

export default async function MiReservaDetallePage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect(`/login?next=/mis-reservas/${id}`)

  const [{ data: reservaRaw }, { data: pagosRaw }] = await Promise.all([
    supabase
      .from("reservas")
      .select(
        `id, codigo, fecha_evento, estado, precio_total, created_at, salon_id,
         salones!salon_id(id, nombre, direccion, ciudad, fotos_salon(url, orden))`
      )
      .eq("id", id)
      .eq("cliente_id", user.id)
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

  const meta          = ESTADO_META[reserva.estado] ?? ESTADO_META.pendiente_pago
  const puedeCancelar = reserva.estado === "pendiente_pago"
  const tieneChat     = reserva.estado === "confirmada" || reserva.estado === "completada"
  const puedeReseñar  = reserva.estado === "completada"

  const fotos     = [...(reserva.salones?.fotos_salon ?? [])].sort((a, b) => a.orden - b.orden)
  const fotoUrl   = fotos[0]?.url ?? null
  const salonId   = reserva.salones?.id ?? reserva.salon_id

  return (
    <div className="bg-goparty-bg-soft min-h-screen">
      <div className="mx-auto max-w-2xl px-4 sm:px-6 py-8 space-y-5">

        {/* Breadcrumb */}
        <nav className="flex items-center gap-1.5 text-xs text-goparty-text-secondary">
          <Link href="/mis-reservas" className="hover:text-goparty-midnight transition-colors">
            Mis reservas
          </Link>
          <ChevronRight className="h-3 w-3 shrink-0" />
          <span className="font-mono font-semibold text-goparty-midnight">{reserva.codigo}</span>
        </nav>

        {/* Tarjeta de estado */}
        <div className={`rounded-2xl border p-4 flex items-start gap-3 ${meta.className}`}>
          <meta.Icon className="h-5 w-5 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-bold">{meta.label}</p>
            <p className="text-xs mt-0.5 opacity-80">{meta.desc}</p>
          </div>
        </div>

        {/* Foto + nombre del salón */}
        <Link
          href={`/salones/${salonId}`}
          className="flex items-center gap-4 bg-white rounded-2xl border border-goparty-border p-4 hover:shadow-[0_4px_16px_rgba(43,98,239,0.07)] transition-shadow"
        >
          <div className="relative w-20 h-16 rounded-xl overflow-hidden shrink-0 bg-goparty-bg-soft">
            {fotoUrl ? (
              <Image
                src={fotoUrl}
                alt={reserva.salones?.nombre ?? "Salón"}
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
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-goparty-midnight truncate">
              {reserva.salones?.nombre ?? "Salón"}
            </p>
            {(reserva.salones?.ciudad || reserva.salones?.direccion) && (
              <p className="text-xs text-goparty-text-secondary mt-0.5 flex items-center gap-1 truncate">
                <MapPin className="h-3 w-3 shrink-0" />
                {reserva.salones.direccion
                  ? `${reserva.salones.direccion}, ${reserva.salones.ciudad ?? ""}`
                  : reserva.salones.ciudad}
              </p>
            )}
          </div>
          <ChevronRight className="h-4 w-4 text-goparty-text-secondary shrink-0" />
        </Link>

        {/* Detalles */}
        <div className="bg-white rounded-2xl border border-goparty-border p-5 space-y-3.5">
          <h2 className="text-sm font-bold text-goparty-midnight">Detalles de la reserva</h2>
          <Detail icon={Calendar} label="Fecha del evento">
            {format(new Date(reserva.fecha_evento), "EEEE d 'de' MMMM 'de' yyyy", { locale: es })}
          </Detail>
          <Detail icon={Clock} label="Reserva creada">
            {format(new Date(reserva.created_at), "d 'de' MMM yyyy", { locale: es })}
          </Detail>
          {reserva.precio_total != null && (
            <Detail icon={CreditCard} label="Total">
              <span className="font-bold text-goparty-midnight">
                {formatMXN(reserva.precio_total)}
              </span>
            </Detail>
          )}
        </div>

        {/* Pagos */}
        {pagos.length > 0 && (
          <div className="bg-white rounded-2xl border border-goparty-border overflow-hidden">
            <div className="px-5 py-4 border-b border-goparty-border flex items-center gap-2">
              <Receipt className="h-4 w-4 text-goparty-text-secondary" />
              <h2 className="text-sm font-bold text-goparty-midnight">Mis pagos</h2>
            </div>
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
                        pago.estado === "completado" ? "text-emerald-600" : "text-amber-600"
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
          </div>
        )}

        {/* Acciones */}
        <div className="space-y-2.5">
          {tieneChat && (
            <Link
              href="/mensajes"
              className="flex items-center justify-center gap-2 w-full px-4 py-3 text-sm font-semibold text-white bg-goparty-primary hover:bg-goparty-primary-dark rounded-[10px] transition-colors"
            >
              <MessageCircle className="h-4 w-4" />
              Mensajes con el anfitrión
            </Link>
          )}

          {puedeReseñar && (
            <Link
              href={`/salones/${salonId}`}
              className="flex items-center justify-center gap-2 w-full px-4 py-3 text-sm font-semibold text-goparty-midnight border border-goparty-border hover:bg-goparty-muted rounded-[10px] transition-colors"
            >
              <Star className="h-4 w-4" />
              Dejar una reseña
            </Link>
          )}

          {puedeCancelar && (
            <div className="bg-white rounded-2xl border border-red-200 p-5">
              <p className="text-xs text-goparty-text-secondary mb-3">
                Solo puedes cancelar mientras la reserva esté pendiente de pago. Una vez confirmada,
                contacta al anfitrión.
              </p>
              <form action={cancelarMiReserva}>
                <input type="hidden" name="id" value={reserva.id} />
                <button
                  type="submit"
                  className="flex items-center gap-2 px-4 py-2 text-xs font-semibold text-red-700 border border-red-300 hover:bg-red-50 rounded-lg transition-colors"
                >
                  <XCircle className="h-3.5 w-3.5" />
                  Cancelar esta reserva
                </button>
              </form>
            </div>
          )}
        </div>

      </div>
    </div>
  )
}

// ── Subcomponentes ─────────────────────────────────────────────────────────────

function Detail({
  icon: Icon,
  label,
  children,
}: {
  icon: React.ElementType
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="flex items-center gap-3">
      <div className="bg-goparty-bg-soft rounded-lg p-1.5 shrink-0">
        <Icon className="h-3.5 w-3.5 text-goparty-text-secondary" />
      </div>
      <div className="flex items-baseline justify-between flex-1 gap-3">
        <span className="text-xs text-goparty-text-secondary whitespace-nowrap">{label}</span>
        <span className="text-sm text-goparty-midnight text-right">{children}</span>
      </div>
    </div>
  )
}
