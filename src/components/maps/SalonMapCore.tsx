"use client"

import { useState, useCallback } from "react"
import { GoogleMap, useJsApiLoader, MarkerF } from "@react-google-maps/api"
import { cn } from "@/lib/utils"
import { MAPS_LIBRARIES, MAPS_LOADER_ID } from "@/lib/maps/loader"

// Estilo minimal GOparty! — paleta fría, sin POIs, similar a Airbnb
const MAP_STYLES: google.maps.MapTypeStyle[] = [
  { elementType: "geometry", stylers: [{ color: "#f8fafc" }] },
  { elementType: "labels.icon", stylers: [{ visibility: "off" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#64748b" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#ffffff" }] },
  { featureType: "poi", stylers: [{ visibility: "off" }] },
  { featureType: "transit", stylers: [{ visibility: "off" }] },
  { featureType: "road", elementType: "geometry", stylers: [{ color: "#ffffff" }] },
  { featureType: "road.arterial", elementType: "labels.text.fill", stylers: [{ color: "#94a3b8" }] },
  { featureType: "road.highway", elementType: "geometry", stylers: [{ color: "#e2e8f0" }] },
  { featureType: "road.highway", elementType: "labels.text.fill", stylers: [{ color: "#94a3b8" }] },
  { featureType: "road.local", elementType: "labels.text.fill", stylers: [{ color: "#cbd5e1" }] },
  { featureType: "water", elementType: "geometry", stylers: [{ color: "#bae6fd" }] },
  { featureType: "water", elementType: "labels.text.fill", stylers: [{ color: "#64748b" }] },
  { featureType: "administrative.locality", elementType: "labels.text.fill", stylers: [{ color: "#475569" }] },
  { featureType: "administrative.neighborhood", elementType: "labels.text.fill", stylers: [{ color: "#94a3b8" }] },
]

export type SalonMapCoreProps = {
  lat: number
  lng: number
  nombre: string
  zoom?: number
  className?: string
}

export function SalonMapCore({ lat, lng, nombre, zoom = 15, className }: SalonMapCoreProps) {
  const [isHovered, setIsHovered] = useState(false)

  const { isLoaded, loadError } = useJsApiLoader({
    googleMapsApiKey: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ?? "",
    id: MAPS_LOADER_ID,
    libraries: MAPS_LIBRARIES,
  })

  const onUnmount = useCallback(() => {}, [])

  if (loadError) {
    return (
      <div className={cn(
        "flex items-center justify-center bg-goparty-bg-soft rounded-2xl border border-goparty-border",
        className
      )}>
        <div className="text-center p-6">
          <p className="text-sm font-medium text-goparty-midnight">No se pudo cargar el mapa</p>
          <p className="text-xs text-goparty-text-secondary mt-1">
            Verifica tu conexión e intenta de nuevo
          </p>
        </div>
      </div>
    )
  }

  if (!isLoaded) {
    return (
      <div className={cn(
        "animate-pulse bg-goparty-bg-soft rounded-2xl",
        className
      )} />
    )
  }

  const markerIcon: google.maps.Symbol = {
    path: "M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z",
    fillColor: "#06B6D4",
    fillOpacity: 1,
    strokeColor: "#ffffff",
    strokeWeight: 2,
    scale: isHovered ? 2.6 : 2.2,
    anchor: new window.google.maps.Point(12, 24),
  }

  return (
    <GoogleMap
      mapContainerClassName={cn("rounded-2xl overflow-hidden w-full h-full", className)}
      center={{ lat, lng }}
      zoom={zoom}
      options={{
        styles: MAP_STYLES,
        disableDefaultUI: true,
        zoomControl: true,
        zoomControlOptions: {
          position: window.google.maps.ControlPosition.RIGHT_BOTTOM,
        },
        gestureHandling: "cooperative",
        clickableIcons: false,
        scrollwheel: false,
        keyboardShortcuts: false,
      }}
      onUnmount={onUnmount}
    >
      <MarkerF
        position={{ lat, lng }}
        title={nombre}
        icon={markerIcon}
        onMouseOver={() => setIsHovered(true)}
        onMouseOut={() => setIsHovered(false)}
        animation={window.google.maps.Animation.DROP}
      />
    </GoogleMap>
  )
}
