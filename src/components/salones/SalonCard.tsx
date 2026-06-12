import Link from "next/link"
import Image from "next/image"
import { Star, Users, CheckCircle2 } from "lucide-react"
import { cn } from "@/lib/utils"
import type { SalonCardData } from "@/types/salones"

type SalonCardProps = {
  salon: SalonCardData
  className?: string
}

export function SalonCard({ salon, className }: SalonCardProps) {
  const {
    id,
    nombre,
    precio_base,
    capacidad_maxima,
    ciudad,
    colonia,
    verificado,
    calificacion_promedio,
    num_resenas,
    foto_url,
  } = salon

  const ubicacion = colonia ? `${colonia}, ${ciudad}` : ciudad
  const precio = new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    maximumFractionDigits: 0,
  }).format(precio_base)

  return (
    <Link
      href={`/salones/${id}`}
      className={cn(
        "group block rounded-[20px] overflow-hidden bg-background transition-shadow duration-300",
        "hover:shadow-[0_8px_24px_rgba(43,98,239,0.10)]",
        className
      )}
    >
      {/* Imagen */}
      <div className="relative aspect-[4/3] overflow-hidden bg-goparty-muted">
        {foto_url ? (
          <Image
            src={foto_url}
            alt={nombre}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(135deg, #eff5fb 0%, #c5ebff 50%, #bae6fd 100%)",
            }}
          />
        )}

        {/* Badge verificado */}
        {verificado && (
          <div className="absolute top-3 left-3 flex items-center gap-1 rounded-full bg-white/90 backdrop-blur-sm px-2.5 py-1 text-xs font-semibold text-goparty-primary shadow-sm">
            <CheckCircle2 className="h-3 w-3" />
            Verificado
          </div>
        )}
      </div>

      {/* Info */}
      <div className="p-3 pt-2.5">
        {/* Rating */}
        {calificacion_promedio != null && num_resenas > 0 && (
          <div className="flex items-center gap-1 mb-1">
            <Star className="h-3.5 w-3.5 fill-goparty-warning text-goparty-warning" />
            <span className="text-xs font-semibold text-goparty-midnight">
              {calificacion_promedio.toFixed(1)}
            </span>
            <span className="text-xs text-goparty-text-secondary">
              ({num_resenas})
            </span>
          </div>
        )}

        {/* Nombre */}
        <h3 className="text-sm font-semibold text-goparty-midnight leading-tight line-clamp-1">
          {nombre}
        </h3>

        {/* Ubicación */}
        <p className="mt-0.5 text-xs text-goparty-text-secondary line-clamp-1">
          {ubicacion}
        </p>

        {/* Capacidad */}
        <div className="mt-1 flex items-center gap-1 text-xs text-goparty-text-secondary">
          <Users className="h-3 w-3" />
          Hasta {capacidad_maxima.toLocaleString("es-MX")} personas
        </div>

        {/* Precio */}
        <div className="mt-2">
          <span className="text-sm font-bold text-goparty-midnight tabular-nums">
            {precio}
          </span>
          <span className="text-xs text-goparty-text-secondary"> / evento</span>
        </div>
      </div>
    </Link>
  )
}

export function SalonCardSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("rounded-[20px] overflow-hidden bg-background", className)}>
      <div className="aspect-[4/3] bg-goparty-muted animate-pulse" />
      <div className="p-3 pt-2.5 space-y-2">
        <div className="h-3 bg-goparty-muted rounded animate-pulse w-3/4" />
        <div className="h-3 bg-goparty-muted rounded animate-pulse w-1/2" />
        <div className="h-3 bg-goparty-muted rounded animate-pulse w-2/3" />
        <div className="h-4 bg-goparty-muted rounded animate-pulse w-1/3 mt-2" />
      </div>
    </div>
  )
}
