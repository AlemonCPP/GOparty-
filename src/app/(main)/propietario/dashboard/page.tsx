import { redirect } from "next/navigation"
import Link from "next/link"
import { format, startOfMonth, startOfDay } from "date-fns"
import { es } from "date-fns/locale"
import {
  Building2,
  CalendarCheck2,
  Star,
  TrendingUp,
  ChevronRight,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Plus,
  ArrowUpRight,
} from "lucide-react"
import { createClient } from "@/lib/supabase/server"

export const metadata = {
  title: "Dashboard — GOparty! Propietario",
}

// ── Tipos locales ──────────────────────────────────────────────────────────────

type EstadoReserva =
  | "pendiente_pago"
  | "confirmada"
  | "completada"
  | "cancelada"
  | "reembolsada"

type SalonRow = {
  id: string
  nombre: string
  estado: string
  calificacion_promedio: number | null
}

type ReservaRow = {
  id: string
  codigo: string
  fecha_evento: string
  estado: EstadoReserva
  precio_total: number | null
  salon_id: string
}

// ── Helpers UI ─────────────────────────────────────────────────────────────────

function formatMXN(amount: number) {
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    maximumFractionDigits: 0,
  }).format(amount)
}

const ESTADO_META: Record<
  EstadoReserva,
  { label: string; className: string; Icon: React.ElementType }
> = {
  pendiente_pago: {
    label: "Pendiente pago",
    className: "bg-amber-50 text-amber-700 border border-amber-200",
    Icon: Clock,
  },
  confirmada: {
    label: "Confirmada",
    className: "bg-emerald-50 text-emerald-700 border border-emerald-200",
    Icon: CheckCircle2,
  },
  completada: {
    label: "Completada",
    className: "bg-slate-100 text-slate-600 border border-slate-200",
    Icon: CheckCircle2,
  },
  cancelada: {
    label: "Cancelada",
    className: "bg-red-50 text-red-700 border border-red-200",
    Icon: XCircle,
  },
  reembolsada: {
    label: "Reembolsada",
    className: "bg-purple-50 text-purple-700 border border-purple-200",
    Icon: AlertCircle,
  },
}

function EstadoBadge({ estado }: { estado: EstadoReserva }) {
  const meta = ESTADO_META[estado] ?? ESTADO_META.pendiente_pago
  const { label, className, Icon } = meta
  return (
    <span
      className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full ${className}`}
    >
      <Icon className="h-3 w-3 shrink-0" />
      {label}
    </span>
  )
}

// ── Data fetching ──────────────────────────────────────────────────────────────

async function getDashboardData(userId: string) {
  const supabase = await createClient()

  // Salones del propietario
  const { data: salonesRaw } = await supabase
    .from("salones")
    .select("id, nombre, estado, calificacion_promedio")
    .eq("propietario_id", userId)

  const salones = (salonesRaw as unknown as SalonRow[]) ?? []
  const salonIds = salones.map((s) => s.id)

  const salonesActivos = salones.filter((s) => s.estado === "activo").length

  const califs = salones
    .map((s) => s.calificacion_promedio)
    .filter((c): c is number => c != null)
  const calificacionProm =
    califs.length > 0
      ? califs.reduce((a, b) => a + b, 0) / califs.length
      : null

  if (salonIds.length === 0) {
    return {
      salones,
      salonesActivos,
      calificacionProm,
      reservasActivasCount: 0,
      ingresosMes: 0,
      proximasReservas: [],
    }
  }

  const hoy = startOfDay(new Date()).toISOString()
  const inicioMes = startOfMonth(new Date()).toISOString()

  const [
    { count: reservasActivasCount },
    { data: reservasMesRaw },
    { data: proximasRaw },
  ] = await Promise.all([
    // Reservas activas (pendiente o confirmada)
    supabase
      .from("reservas")
      .select("id", { count: "exact", head: true })
      .in("salon_id", salonIds)
      .in("estado", ["pendiente_pago", "confirmada"]),

    // Reservas confirmadas/completadas este mes para ingresos
    supabase
      .from("reservas")
      .select("precio_total")
      .in("salon_id", salonIds)
      .in("estado", ["confirmada", "completada"])
      .gte("created_at", inicioMes),

    // Próximas reservas (con fecha ≥ hoy)
    supabase
      .from("reservas")
      .select("id, codigo, fecha_evento, estado, precio_total, salon_id")
      .in("salon_id", salonIds)
      .gte("fecha_evento", hoy)
      .in("estado", ["pendiente_pago", "confirmada"])
      .order("fecha_evento", { ascending: true })
      .limit(8),
  ])

  const ingresosMes = ((reservasMesRaw as unknown as { precio_total: number | null }[]) ?? [])
    .reduce((sum, r) => sum + (r.precio_total ?? 0), 0)

  const proximasReservas = (proximasRaw as unknown as ReservaRow[]) ?? []

  return {
    salones,
    salonesActivos,
    calificacionProm,
    reservasActivasCount: reservasActivasCount ?? 0,
    ingresosMes,
    proximasReservas,
  }
}

// ── Page ───────────────────────────────────────────────────────────────────────

export default async function PropietarioDashboardPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect("/login?next=/propietario/dashboard")

  const {
    salones,
    salonesActivos,
    calificacionProm,
    reservasActivasCount,
    ingresosMes,
    proximasReservas,
  } = await getDashboardData(user.id)

  // Nombre de salón por id (para la tabla)
  const salonNombreMap = Object.fromEntries(salones.map((s) => [s.id, s.nombre]))

  const mesActual = format(new Date(), "MMMM yyyy", { locale: es })
  // Capitalize first letter
  const mesLabel = mesActual.charAt(0).toUpperCase() + mesActual.slice(1)

  return (
    <div className="space-y-7">
      {/* ── Encabezado ────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-goparty-midnight font-heading">Dashboard</h1>
          <p className="text-sm text-goparty-text-secondary mt-0.5">{mesLabel}</p>
        </div>
        <Link
          href="/propietario/salones/nuevo"
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-goparty-primary hover:bg-goparty-primary-dark rounded-[10px] transition-colors"
        >
          <Plus className="h-4 w-4" />
          Agregar salón
        </Link>
      </div>

      {/* ── KPI Cards ─────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          label="Salones activos"
          value={salonesActivos}
          icon={Building2}
          color="blue"
          href="/propietario/salones"
        />
        <KpiCard
          label="Reservas próximas"
          value={reservasActivasCount}
          icon={CalendarCheck2}
          color="green"
          href="/propietario/reservas"
        />
        <KpiCard
          label="Calificación"
          value={calificacionProm != null ? calificacionProm.toFixed(1) : "—"}
          icon={Star}
          color="amber"
          suffix={calificacionProm != null ? "/ 5.0" : undefined}
          href="/propietario/resenas"
        />
        <KpiCard
          label={`Ingresos (${format(new Date(), "MMM", { locale: es })})`}
          value={formatMXN(ingresosMes)}
          icon={TrendingUp}
          color="cyan"
        />
      </div>

      {/* ── Próximas reservas ─────────────────────────────── */}
      <section className="bg-white rounded-2xl border border-goparty-border overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-goparty-border">
          <h2 className="text-sm font-bold text-goparty-midnight">Próximas reservas</h2>
          <Link
            href="/propietario/reservas"
            className="inline-flex items-center gap-1 text-xs font-semibold text-goparty-primary hover:underline"
          >
            Ver todas
            <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {proximasReservas.length === 0 ? (
          <EmptyReservas hasSalones={salonesActivos > 0} />
        ) : (
          <ReservasTable reservas={proximasReservas} salonNombreMap={salonNombreMap} />
        )}
      </section>

      {/* ── Mis salones (resumen rápido) ─────────────────── */}
      {salones.length > 0 && (
        <section className="bg-white rounded-2xl border border-goparty-border overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-goparty-border">
            <h2 className="text-sm font-bold text-goparty-midnight">Mis salones</h2>
            <Link
              href="/propietario/salones"
              className="inline-flex items-center gap-1 text-xs font-semibold text-goparty-primary hover:underline"
            >
              Gestionar
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <SalonesResumen salones={salones} />
        </section>
      )}

      {/* ── Estado vacío: sin salones ─────────────────────── */}
      {salones.length === 0 && <EmptySalones />}
    </div>
  )
}

// ── Subcomponentes ─────────────────────────────────────────────────────────────

type KpiColor = "blue" | "green" | "amber" | "cyan"

const KPI_COLORS: Record<KpiColor, { bg: string; icon: string }> = {
  blue:  { bg: "bg-blue-50",   icon: "text-goparty-primary" },
  green: { bg: "bg-emerald-50", icon: "text-emerald-600"    },
  amber: { bg: "bg-amber-50",  icon: "text-amber-600"       },
  cyan:  { bg: "bg-cyan-50",   icon: "text-goparty-accent"  },
}

function KpiCard({
  label,
  value,
  icon: Icon,
  color,
  suffix,
  href,
}: {
  label: string
  value: string | number
  icon: React.ElementType
  color: KpiColor
  suffix?: string
  href?: string
}) {
  const { bg, icon: iconColor } = KPI_COLORS[color]

  const inner = (
    <div className="bg-white rounded-2xl border border-goparty-border p-4 hover:shadow-[0_4px_16px_rgba(43,98,239,0.08)] transition-shadow">
      <div className="flex items-start justify-between mb-3">
        <div className={`${bg} rounded-xl p-2`}>
          <Icon className={`h-4 w-4 ${iconColor}`} />
        </div>
        {href && <ArrowUpRight className="h-3.5 w-3.5 text-goparty-text-secondary opacity-60" />}
      </div>
      <div className="flex items-baseline gap-1.5">
        <span className="text-xl font-bold text-goparty-midnight tabular-nums leading-none">
          {value}
        </span>
        {suffix && (
          <span className="text-xs text-goparty-text-secondary">{suffix}</span>
        )}
      </div>
      <p className="text-xs text-goparty-text-secondary mt-1">{label}</p>
    </div>
  )

  return href ? <Link href={href}>{inner}</Link> : inner
}

function ReservasTable({
  reservas,
  salonNombreMap,
}: {
  reservas: ReservaRow[]
  salonNombreMap: Record<string, string>
}) {
  return (
    <>
      {/* Tabla — desktop */}
      <div className="hidden sm:block overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-goparty-border bg-goparty-bg-soft">
              <th className="text-left text-xs font-semibold text-goparty-text-secondary px-5 py-3">
                Código
              </th>
              <th className="text-left text-xs font-semibold text-goparty-text-secondary px-5 py-3">
                Salón
              </th>
              <th className="text-left text-xs font-semibold text-goparty-text-secondary px-5 py-3">
                Fecha evento
              </th>
              <th className="text-left text-xs font-semibold text-goparty-text-secondary px-5 py-3">
                Estado
              </th>
              <th className="text-right text-xs font-semibold text-goparty-text-secondary px-5 py-3">
                Total
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-goparty-border">
            {reservas.map((r) => (
              <tr key={r.id} className="hover:bg-goparty-bg-soft transition-colors">
                <td className="px-5 py-3.5">
                  <Link
                    href={`/propietario/reservas/${r.id}`}
                    className="font-mono text-xs font-semibold text-goparty-primary hover:underline"
                  >
                    {r.codigo}
                  </Link>
                </td>
                <td className="px-5 py-3.5 text-goparty-midnight font-medium truncate max-w-[160px]">
                  {salonNombreMap[r.salon_id] ?? "—"}
                </td>
                <td className="px-5 py-3.5 text-goparty-text-secondary whitespace-nowrap">
                  {format(new Date(r.fecha_evento), "d MMM yyyy", { locale: es })}
                </td>
                <td className="px-5 py-3.5">
                  <EstadoBadge estado={r.estado} />
                </td>
                <td className="px-5 py-3.5 text-right font-semibold text-goparty-midnight tabular-nums">
                  {r.precio_total != null ? formatMXN(r.precio_total) : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Lista — móvil */}
      <div className="sm:hidden divide-y divide-goparty-border">
        {reservas.map((r) => (
          <Link
            key={r.id}
            href={`/propietario/reservas/${r.id}`}
            className="flex items-center justify-between px-4 py-3.5 hover:bg-goparty-bg-soft transition-colors"
          >
            <div className="min-w-0">
              <p className="font-mono text-xs font-semibold text-goparty-primary">{r.codigo}</p>
              <p className="text-sm font-medium text-goparty-midnight truncate">
                {salonNombreMap[r.salon_id] ?? "—"}
              </p>
              <p className="text-xs text-goparty-text-secondary mt-0.5">
                {format(new Date(r.fecha_evento), "d MMM yyyy", { locale: es })}
              </p>
            </div>
            <div className="ml-3 text-right shrink-0">
              <EstadoBadge estado={r.estado} />
              {r.precio_total != null && (
                <p className="text-xs font-semibold text-goparty-midnight tabular-nums mt-1.5">
                  {formatMXN(r.precio_total)}
                </p>
              )}
            </div>
          </Link>
        ))}
      </div>
    </>
  )
}

function SalonesResumen({ salones }: { salones: SalonRow[] }) {
  return (
    <div className="divide-y divide-goparty-border">
      {salones.slice(0, 5).map((salon) => (
        <div key={salon.id} className="flex items-center justify-between px-5 py-3.5">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`h-2 w-2 rounded-full shrink-0 ${
                salon.estado === "activo"
                  ? "bg-goparty-success"
                  : "bg-goparty-text-secondary"
              }`}
            />
            <span className="text-sm font-medium text-goparty-midnight truncate">
              {salon.nombre}
            </span>
          </div>
          <div className="flex items-center gap-4 ml-3 shrink-0">
            {salon.calificacion_promedio != null && (
              <span className="flex items-center gap-1 text-xs text-goparty-text-secondary">
                <Star className="h-3 w-3 fill-goparty-warning text-goparty-warning" />
                {salon.calificacion_promedio.toFixed(1)}
              </span>
            )}
            <Link
              href={`/propietario/salones/${salon.id}`}
              className="text-xs font-semibold text-goparty-primary hover:underline"
            >
              Editar
            </Link>
          </div>
        </div>
      ))}
    </div>
  )
}

function EmptyReservas({ hasSalones }: { hasSalones: boolean }) {
  return (
    <div className="px-6 py-12 text-center">
      <CalendarCheck2 className="h-10 w-10 text-goparty-muted mx-auto mb-3" />
      <p className="text-sm font-semibold text-goparty-midnight">Sin reservas próximas</p>
      <p className="text-xs text-goparty-text-secondary mt-1">
        {hasSalones
          ? "Comparte tus salones para empezar a recibir reservas"
          : "Agrega tu primer salón para empezar"}
      </p>
    </div>
  )
}

function EmptySalones() {
  return (
    <div className="bg-white rounded-2xl border border-dashed border-goparty-border px-8 py-14 text-center">
      <Building2 className="h-12 w-12 text-goparty-muted mx-auto mb-4" />
      <p className="text-base font-bold text-goparty-midnight">Aún no tienes salones</p>
      <p className="text-sm text-goparty-text-secondary mt-1 mb-5">
        Publica tu primer salón y empieza a recibir reservas en GOparty!
      </p>
      <Link
        href="/propietario/salones/nuevo"
        className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-goparty-primary hover:bg-goparty-primary-dark rounded-[10px] transition-colors"
      >
        <Plus className="h-4 w-4" />
        Agregar mi primer salón
      </Link>
    </div>
  )
}
