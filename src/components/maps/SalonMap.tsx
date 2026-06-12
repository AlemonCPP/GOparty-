"use client"

import { useState, useEffect, useRef } from "react"
import dynamic from "next/dynamic"
import { cn } from "@/lib/utils"
import type { SalonMapCoreProps } from "./SalonMapCore"

// Solo se carga cuando el componente monta en el cliente
const SalonMapCore = dynamic(
  () => import("./SalonMapCore").then((m) => m.SalonMapCore),
  {
    ssr: false,
    loading: () => <MapSkeleton />,
  }
)

function MapSkeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "animate-pulse bg-gradient-to-br from-goparty-bg-soft to-goparty-accent-light/20 rounded-2xl",
        className
      )}
    />
  )
}

type SalonMapProps = SalonMapCoreProps & {
  /** Altura del mapa. Default: "h-64 md:h-80" */
  containerClassName?: string
}

/**
 * Mapa de salón con lazy loading por Intersection Observer.
 * Solo carga la API de Google Maps cuando el mapa entra en el viewport.
 * Úsalo en páginas de detalle de salón.
 *
 * @example
 * <SalonMap lat={22.1565} lng={-100.9855} nombre="Salón Jardines" />
 */
export function SalonMap({
  lat,
  lng,
  nombre,
  zoom = 15,
  className,
  containerClassName,
}: SalonMapProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    const el = containerRef.current
    if (!el) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true)
          observer.disconnect()
        }
      },
      { threshold: 0.05, rootMargin: "100px" }
    )

    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return (
    <div
      ref={containerRef}
      className={cn("w-full h-64 md:h-80", containerClassName)}
    >
      {isVisible ? (
        <SalonMapCore
          lat={lat}
          lng={lng}
          nombre={nombre}
          zoom={zoom}
          className={cn("w-full h-full", className)}
        />
      ) : (
        <MapSkeleton className="w-full h-full" />
      )}
    </div>
  )
}
