import { Suspense } from "react"
import Link from "next/link"
import { ArrowRight, Baby, Crown, Music, Wine, Heart, Gift, Search, ShieldCheck, MessageCircle, CheckCircle2 } from "lucide-react"
import { createClient } from "@/lib/supabase/server"
import { SalonCard, SalonCardSkeleton } from "@/components/salones/SalonCard"
import { SearchBar } from "@/components/search/SearchBar"
import type { SalonCardData } from "@/types/salones"

export const metadata = {
  title: "GOparty! - Renta de salones para fiestas en San Luis Potosí",
  description:
    "Encuentra y reserva el salón perfecto en San Luis Potosí. Más de 200 salones verificados para quinceañeras, bodas, fiestas infantiles y más.",
}

// ─── Categorías ────────────────────────────────────────────────────────────────

const categorias = [
  { label: "Infantiles",   href: "/salones?tipo=infantil",     icon: Baby   },
  { label: "Quinceañeras", href: "/salones?tipo=quinceanera",  icon: Crown  },
  { label: "Adolescentes", href: "/salones?tipo=adolescentes", icon: Music  },
  { label: "Adultos",      href: "/salones?tipo=adultos",      icon: Wine   },
  { label: "Bodas",        href: "/salones?tipo=boda",         icon: Heart  },
  { label: "Cumpleaños",   href: "/salones?tipo=cumpleanos",   icon: Gift   },
]

const tiposDestacados = [
  {
    label:    "Fiestas infantiles",
    sublabel: "Salones llenos de magia",
    href:     "/salones?tipo=infantil",
    gradient: "from-sky-400 to-blue-500",
  },
  {
    label:    "Quinceañeras",
    sublabel: "Para celebrar a lo grande",
    href:     "/salones?tipo=quinceanera",
    gradient: "from-violet-400 to-purple-600",
  },
  {
    label:    "Eventos adultos",
    sublabel: "Lounge, terraza y bar",
    href:     "/salones?tipo=adultos",
    gradient: "from-slate-600 to-slate-800",
  },
]

const pasos = [
  {
    n: "1",
    titulo: "Busca y compara",
    desc: "Filtra por zona, capacidad y servicios. Compara fotos y reseñas reales.",
    icon: Search,
  },
  {
    n: "2",
    titulo: "Reserva en línea",
    desc: "Paga seguro con tarjeta o transferencia. Pago protegido hasta tu evento.",
    icon: ShieldCheck,
  },
  {
    n: "3",
    titulo: "Disfruta tu fiesta",
    desc: "Soporte por WhatsApp durante todo el evento. Tú solo celebra.",
    icon: MessageCircle,
  },
]

const trustStats = [
  { stat: "Solo 3% de comisión",    detail: "La más baja del mercado" },
  { stat: "Salones verificados",    detail: "Visitamos cada espacio" },
  { stat: "Soporte WhatsApp 24/7",  detail: "Durante todo tu evento" },
]

// ─── Fetch salones ─────────────────────────────────────────────────────────────

async function fetchSalonesDestacados(): Promise<SalonCardData[]> {
  try {
    const supabase = await createClient()
    const { data, error } = await supabase
      .from("salones")
      .select(`
        id,
        nombre,
        slug,
        precio_base,
        capacidad_maxima,
        ciudad,
        colonia,
        verificado,
        calificacion_promedio,
        num_resenas,
        fotos_salon(url, orden)
      `)
      .eq("estado", "activo")
      .eq("destacado", true)
      .order("calificacion_promedio", { ascending: false })
      .limit(4)

    if (error || !data) return []

    return data.map((s: any) => ({
      id:                  s.id,
      nombre:              s.nombre,
      slug:                s.slug ?? s.id,
      precio_base:         s.precio_base,
      capacidad_maxima:    s.capacidad_maxima,
      ciudad:              s.ciudad ?? "San Luis Potosí",
      colonia:             s.colonia ?? null,
      verificado:          s.verificado ?? false,
      calificacion_promedio: s.calificacion_promedio ?? null,
      num_resenas:         s.num_resenas ?? 0,
      foto_url:
        Array.isArray(s.fotos_salon) && s.fotos_salon.length > 0
          ? s.fotos_salon.sort((a: any, b: any) => a.orden - b.orden)[0].url
          : null,
    }))
  } catch {
    return []
  }
}

// ─── Async section: Salones destacados ────────────────────────────────────────

async function SalonesDestacados() {
  const salones = await fetchSalonesDestacados()

  if (!salones.length) {
    return (
      <div className="rounded-2xl border border-dashed border-goparty-border bg-goparty-bg-soft px-8 py-16 text-center">
        <p className="text-base font-medium text-goparty-midnight">
          Estamos verificando los primeros salones de SLP
        </p>
        <p className="mt-1 text-sm text-goparty-text-secondary">
          Vuelve pronto — se vienen muy buenas opciones.
        </p>
        <Link
          href="/salones"
          className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-goparty-primary hover:underline"
        >
          Explorar todos <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
      {salones.map(salon => (
        <SalonCard key={salon.id} salon={salon} />
      ))}
    </div>
  )
}

function SalonesDestacadosSkeleton() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
      {Array.from({ length: 4 }).map((_, i) => (
        <SalonCardSkeleton key={i} />
      ))}
    </div>
  )
}

// ─── Page ──────────────────────────────────────────────────────────────────────

export default function HomePage() {
  return (
    <>
      {/* ── Hero ────────────────────────────────────────────── */}
      <section
        style={{
          background:
            "radial-gradient(1200px 600px at 20% 0px, rgba(37,99,235,0.18), transparent 60%), " +
            "radial-gradient(1000px 600px at 100% 100%, rgba(6,182,212,0.18), transparent 60%), " +
            "linear-gradient(to bottom, #ffffff, #f7fafd)",
        }}
        className="relative overflow-hidden pb-20 pt-16 md:pt-24"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-center text-center gap-6 max-w-3xl mx-auto">
            {/* Badge */}
            <span className="inline-flex items-center gap-1.5 rounded-full bg-goparty-accent-light px-3 py-1 text-xs font-semibold text-goparty-primary">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Solo 3% de comisión
            </span>

            {/* H1 */}
            <h1
              className="font-display font-extrabold text-goparty-midnight"
              style={{ fontSize: "clamp(2.5rem, 5vw, 3.5rem)", lineHeight: 1.05, letterSpacing: "-0.025em" }}
            >
              Tu fiesta{" "}
              <span className="text-goparty-primary">empieza</span> aquí
            </h1>

            {/* Subtitle */}
            <p className="text-lg text-goparty-text-secondary max-w-lg leading-relaxed">
              Encuentra y reserva el salón perfecto en San Luis Potosí.{" "}
              Más de 200 salones verificados, sin sorpresas.
            </p>

            {/* Search bar */}
            <SearchBar className="w-full" />

            {/* Trust badges */}
            <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-goparty-text-secondary">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-goparty-success" />
                Salones verificados
              </span>
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-goparty-success" />
                Pago protegido
              </span>
              <span className="flex items-center gap-1.5">
                <MessageCircle className="h-4 w-4 text-goparty-success" />
                Soporte WhatsApp 24/7
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ── Categorías ──────────────────────────────────────── */}
      <section className="border-b border-goparty-border bg-background py-4">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-hide">
            {categorias.map(({ label, href, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                className="flex-none flex items-center gap-2 whitespace-nowrap rounded-full border border-goparty-border bg-background px-4 py-2 text-sm font-medium text-goparty-midnight transition-colors hover:bg-goparty-muted hover:border-goparty-primary/30"
              >
                <Icon className="h-4 w-4 text-goparty-primary" />
                {label}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ── Salones destacados ───────────────────────────────── */}
      <section className="py-14 bg-background" id="salones-destacados">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between mb-7">
            <div>
              <h2 className="text-2xl font-display font-bold text-goparty-midnight">
                Salones destacados en SLP
              </h2>
              <p className="mt-1 text-sm text-goparty-text-secondary">
                Los favoritos de las familias potosinas este mes.
              </p>
            </div>
            <Link
              href="/salones"
              className="hidden sm:flex items-center gap-1.5 text-sm font-semibold text-goparty-primary hover:underline underline-offset-2"
            >
              Ver todos <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <Suspense fallback={<SalonesDestacadosSkeleton />}>
            <SalonesDestacados />
          </Suspense>

          <div className="mt-6 flex justify-center sm:hidden">
            <Link
              href="/salones"
              className="flex items-center gap-1.5 text-sm font-semibold text-goparty-primary hover:underline underline-offset-2"
            >
              Ver todos los salones <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* ── Explora por tipo ────────────────────────────────── */}
      <section className="py-14 bg-goparty-bg-soft">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-display font-bold text-goparty-midnight mb-7">
            Explora por tipo de fiesta
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {tiposDestacados.map(({ label, sublabel, href, gradient }) => (
              <Link
                key={href}
                href={href}
                className="group relative rounded-2xl overflow-hidden aspect-[4/3]"
              >
                <div className={`absolute inset-0 bg-gradient-to-br ${gradient} transition-transform duration-500 group-hover:scale-105`} />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                <div className="absolute bottom-0 left-0 p-5">
                  <h3 className="text-lg font-bold text-white">{label}</h3>
                  <p className="text-sm text-white/80">{sublabel}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ── Cómo funciona ────────────────────────────────────── */}
      <section className="py-14 bg-background" id="como-funciona">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-display font-bold text-goparty-midnight">
              Así de fácil es
            </h2>
            <p className="mt-2 text-base text-goparty-text-secondary">
              Reserva tu salón en minutos. Sin filas, sin llamadas.
            </p>
          </div>

          {/* Pasos */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-14">
            {pasos.map(({ n, titulo, desc, icon: Icon }) => (
              <div key={n} className="relative flex flex-col items-center text-center gap-4">
                <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl bg-goparty-primary/10">
                  <Icon className="h-7 w-7 text-goparty-primary" />
                  <span className="absolute -top-2 -right-2 flex h-6 w-6 items-center justify-center rounded-full bg-goparty-primary text-xs font-bold text-white">
                    {n}
                  </span>
                </div>
                <div>
                  <h3 className="text-base font-bold text-goparty-midnight">{titulo}</h3>
                  <p className="mt-1 text-sm text-goparty-text-secondary leading-relaxed">{desc}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Trust stats */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {trustStats.map(({ stat, detail }) => (
              <div
                key={stat}
                className="rounded-2xl border border-goparty-border bg-goparty-bg-soft px-6 py-5 text-center"
              >
                <p className="text-base font-bold text-goparty-midnight">{stat}</p>
                <p className="mt-0.5 text-sm text-goparty-text-secondary">{detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA Anfitriones ─────────────────────────────────── */}
      <section className="py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div
            className="relative overflow-hidden rounded-3xl px-8 py-14 text-center md:px-16"
            style={{
              background:
                "linear-gradient(135deg, #2b62ef 0%, #1442be 60%, #0f182b 100%)",
            }}
          >
            {/* Glow decorativo */}
            <div
              className="pointer-events-none absolute -top-32 -right-32 h-96 w-96 rounded-full opacity-20"
              style={{ background: "radial-gradient(circle, #00b8d8, transparent)" }}
            />
            <div className="relative flex flex-col items-center gap-4 max-w-2xl mx-auto">
              <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold text-white/90">
                Para anfitriones en SLP
              </span>
              <h2 className="text-2xl md:text-3xl font-display font-bold text-white">
                ¿Tienes un salón?{" "}
                <span className="text-goparty-accent">Únete a GOparty!</span>
              </h2>
              <p className="text-base text-white/80 leading-relaxed">
                Publica gratis y solo paga 3% por reservación confirmada. Llena tu agenda
                con cientos de familias buscando tu espacio.
              </p>
              <Link
                href="/propietario/salones/nuevo"
                className="mt-2 inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-bold text-goparty-primary hover:bg-goparty-accent-light transition-colors"
              >
                Publicar mi salón <ArrowRight className="h-4 w-4" />
              </Link>
              <p className="text-xs text-white/60">
                Sin mensualidades · Sin permanencia
              </p>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
