"use client"

import { useState, useRef, useCallback } from "react"
import { Autocomplete, useJsApiLoader } from "@react-google-maps/api"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { MapPin, Loader2, X, CheckCircle2 } from "lucide-react"
import { cn } from "@/lib/utils"
import { MAPS_LIBRARIES, MAPS_LOADER_ID } from "@/lib/maps/loader"
import type { DireccionComponents, DireccionResult } from "@/lib/maps/utils"

// Re-export para que consumidores no necesiten importar de dos lugares
export type { DireccionComponents, DireccionResult }

// ─── Configuración ─────────────────────────────────────────────────────────────

// Bounds de SLP: cubre la ciudad y municipios cercanos (Soledad, Mexquitic, etc.)
const SLP_BOUNDS: google.maps.LatLngBoundsLiteral = {
  north: 22.50,
  south: 21.80,
  east:  -100.55,
  west:  -101.45,
}

const AUTOCOMPLETE_OPTIONS: google.maps.places.AutocompleteOptions = {
  bounds: SLP_BOUNDS,
  strictBounds: false,          // Permite resultados fuera de SLP si no hay locales
  componentRestrictions: { country: "mx" },
  types: ["address"],           // Solo direcciones físicas, sin negocios
  fields: ["address_components", "formatted_address", "geometry"],
}

// ─── Helper: extrae componentes de la respuesta de Places ──────────────────────

function extractComponents(
  raw: google.maps.GeocoderAddressComponent[]
): DireccionComponents {
  const get = (...types: string[]): string => {
    for (const type of types) {
      const match = raw.find((c) => c.types.includes(type))
      if (match) return match.long_name
    }
    return ""
  }

  return {
    calle:        get("route"),
    numero:       get("street_number"),
    colonia:      get("sublocality_level_1", "sublocality", "neighborhood"),
    ciudad:       get("locality", "administrative_area_level_2"),
    estado:       get("administrative_area_level_1"),
    codigoPostal: get("postal_code"),
  }
}

// ─── Props ─────────────────────────────────────────────────────────────────────

type AddressAutocompleteProps = {
  /** Callback cuando el usuario selecciona una dirección válida */
  onSelect: (result: DireccionResult) => void
  /** Callback cuando se limpia el campo */
  onClear?: () => void
  defaultValue?: string
  label?: string
  placeholder?: string
  className?: string
  /** Mensaje de error externo (ej. de react-hook-form) */
  error?: string
  disabled?: boolean
  required?: boolean
}

// ─── Componente ────────────────────────────────────────────────────────────────

/**
 * Input con autocompletado de Google Places.
 * Restringido a México, con sesgo hacia San Luis Potosí.
 * Devuelve dirección formateada + lat/lng + componentes individuales.
 *
 * @example
 * <AddressAutocomplete
 *   onSelect={({ formattedAddress, lat, lng, components }) => {
 *     setValue("direccion", formattedAddress)
 *     setValue("lat", lat)
 *     setValue("lng", lng)
 *   }}
 * />
 */
export function AddressAutocomplete({
  onSelect,
  onClear,
  defaultValue = "",
  label = "Dirección del salón",
  placeholder = "Ej: Av. Venustiano Carranza 100, Zona Centro",
  className,
  error,
  disabled,
  required,
}: AddressAutocompleteProps) {
  const [inputValue, setInputValue]     = useState(defaultValue)
  const [isConfirmed, setIsConfirmed]   = useState(!!defaultValue)
  const autocompleteRef = useRef<google.maps.places.Autocomplete | null>(null)

  const { isLoaded, loadError } = useJsApiLoader({
    googleMapsApiKey: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ?? "",
    id: MAPS_LOADER_ID,
    libraries: MAPS_LIBRARIES,
  })

  const onLoad = useCallback(
    (instance: google.maps.places.Autocomplete) => {
      autocompleteRef.current = instance
    },
    []
  )

  const onPlaceChanged = useCallback(() => {
    const place = autocompleteRef.current?.getPlace()

    if (!place?.geometry?.location || !place.address_components) return

    const result: DireccionResult = {
      formattedAddress: place.formatted_address ?? inputValue,
      lat: place.geometry.location.lat(),
      lng: place.geometry.location.lng(),
      components: extractComponents(place.address_components),
    }

    setInputValue(result.formattedAddress)
    setIsConfirmed(true)
    onSelect(result)
  }, [inputValue, onSelect])

  const handleClear = useCallback(() => {
    setInputValue("")
    setIsConfirmed(false)
    onClear?.()
  }, [onClear])

  // ── Estados de la UI ─────────────────────────────────────────────────────────

  const showMinHint = inputValue.length > 0 && inputValue.length < 3
  const hasError    = !!error && !showMinHint

  // ── Error de carga de la API ─────────────────────────────────────────────────

  if (loadError) {
    return (
      <div className={cn("space-y-1.5", className)}>
        {label && (
          <Label>
            {label}
            {required && <span className="text-red-500 ml-1">*</span>}
          </Label>
        )}
        <Input placeholder={placeholder} disabled />
        <p className="text-xs text-red-500">
          No se pudo cargar la búsqueda de direcciones
        </p>
      </div>
    )
  }

  // ── Render principal ─────────────────────────────────────────────────────────

  return (
    <div className={cn("space-y-1.5", className)}>
      {/* Label */}
      {label && (
        <Label htmlFor="address-autocomplete">
          {label}
          {required && <span className="text-red-500 ml-1">*</span>}
        </Label>
      )}

      {/* Input wrapper */}
      <div className="relative">
        {/* Ícono de pin */}
        <MapPin
          className={cn(
            "absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 pointer-events-none z-10 transition-colors",
            isConfirmed
              ? "text-goparty-accent"
              : "text-goparty-text-secondary"
          )}
        />

        {/* Autocomplete de Google Maps (cargado dinámicamente) */}
        {isLoaded ? (
          <Autocomplete
            onLoad={onLoad}
            onPlaceChanged={onPlaceChanged}
            options={AUTOCOMPLETE_OPTIONS}
          >
            <Input
              id="address-autocomplete"
              value={inputValue}
              onChange={(e) => {
                setInputValue(e.target.value)
                // Si el usuario edita después de confirmar, resetea la confirmación
                if (isConfirmed) setIsConfirmed(false)
              }}
              placeholder={placeholder}
              disabled={disabled}
              autoComplete="off"
              className={cn(
                "pl-9 pr-9 transition-colors",
                isConfirmed && "border-goparty-accent bg-goparty-accent-light/20",
                hasError   && "border-red-400 focus-visible:ring-red-400/50"
              )}
            />
          </Autocomplete>
        ) : (
          // Skeleton mientras carga la API
          <Input
            placeholder="Cargando..."
            disabled
            className="pl-9 pr-9"
          />
        )}

        {/* Iconos del lado derecho */}
        <div className="absolute right-3 top-1/2 -translate-y-1/2 z-10">
          {!isLoaded && (
            <Loader2 className="h-4 w-4 text-goparty-text-secondary animate-spin" />
          )}
          {isLoaded && isConfirmed && !disabled && (
            <button
              type="button"
              onClick={handleClear}
              className="text-goparty-text-secondary hover:text-goparty-midnight transition-colors"
              aria-label="Limpiar dirección"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Mensajes de estado */}
      {showMinHint && (
        <p className="text-xs text-goparty-text-secondary">
          Escribe al menos 3 caracteres para buscar
        </p>
      )}
      {hasError && (
        <p className="text-xs text-red-500">{error}</p>
      )}
      {isConfirmed && !hasError && (
        <p className="text-xs text-goparty-success flex items-center gap-1">
          <CheckCircle2 className="h-3 w-3" />
          Dirección confirmada
        </p>
      )}
    </div>
  )
}
