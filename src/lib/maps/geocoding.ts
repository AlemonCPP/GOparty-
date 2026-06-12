/**
 * SERVIDOR ÚNICAMENTE — no importar desde componentes "use client".
 * Usa: import { geocodeAddress, reverseGeocode } from "@/lib/maps/geocoding"
 * desde Server Components, Route Handlers o Server Actions.
 */

// ─── Tipos ─────────────────────────────────────────────────────────────────────

export type GeocoderResult = {
  lat: number
  lng: number
  formattedAddress: string
}

export type GeocoderError =
  | "NOT_FOUND"       // ZERO_RESULTS
  | "QUOTA_EXCEEDED"  // OVER_DAILY_LIMIT / OVER_QUERY_LIMIT
  | "DENIED"          // REQUEST_DENIED — API key inválida o sin permisos
  | "INVALID"         // INVALID_REQUEST
  | "UNKNOWN"         // Cualquier otro error de la API

type ApiStatus =
  | "OK"
  | "ZERO_RESULTS"
  | "OVER_DAILY_LIMIT"
  | "OVER_QUERY_LIMIT"
  | "REQUEST_DENIED"
  | "INVALID_REQUEST"
  | "UNKNOWN_ERROR"

// ─── Cache en memoria ──────────────────────────────────────────────────────────
// Simple FIFO, máx 200 entradas. Por proceso; se reinicia con el servidor.
// Para producción con múltiples instancias usar Redis o Supabase.

const cache = new Map<string, GeocoderResult>()
const MAX_CACHE = 200

function cacheSet(key: string, value: GeocoderResult): void {
  if (cache.size >= MAX_CACHE) {
    // Evicta la entrada más antigua (primera insertada)
    const oldest = cache.keys().next().value
    if (oldest !== undefined) cache.delete(oldest)
  }
  cache.set(key, value)
}

// ─── Helper interno ────────────────────────────────────────────────────────────

function getApiKey(): string {
  // Prefiere la key de servidor (sin restricción de dominio).
  // Fallback a NEXT_PUBLIC para desarrollo sin config extra.
  const key =
    process.env.GOOGLE_MAPS_SERVER_KEY ??
    process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY

  if (!key) {
    throw new Error(
      "[GOparty/geocoding] GOOGLE_MAPS_SERVER_KEY no está configurado. " +
      "Agrega la variable a .env.local"
    )
  }
  return key
}

function mapStatus(status: ApiStatus): GeocoderError {
  switch (status) {
    case "ZERO_RESULTS":     return "NOT_FOUND"
    case "OVER_DAILY_LIMIT":
    case "OVER_QUERY_LIMIT": return "QUOTA_EXCEEDED"
    case "REQUEST_DENIED":   return "DENIED"
    case "INVALID_REQUEST":  return "INVALID"
    default:                 return "UNKNOWN"
  }
}

type RawResult = {
  geometry: { location: { lat: number; lng: number } }
  formatted_address: string
}

async function fetchGeocoding(
  params: Record<string, string>
): Promise<RawResult[] | null> {
  const url = new URL("https://maps.googleapis.com/maps/api/geocode/json")
  url.searchParams.set("key", getApiKey())
  url.searchParams.set("region", "mx")
  url.searchParams.set("language", "es")

  for (const [k, v] of Object.entries(params)) {
    url.searchParams.set(k, v)
  }

  const res = await fetch(url.toString(), {
    // Next.js data cache: 24h — las coordenadas de una dirección no cambian
    next: { revalidate: 86_400 },
  })

  if (!res.ok) {
    throw new Error(`[GOparty/geocoding] HTTP ${res.status} al llamar la API`)
  }

  const data = (await res.json()) as { status: ApiStatus; results: RawResult[] }

  if (data.status === "ZERO_RESULTS") return null

  if (data.status !== "OK") {
    const code = mapStatus(data.status)
    const messages: Record<GeocoderError, string> = {
      NOT_FOUND:      "Dirección no encontrada",
      QUOTA_EXCEEDED: "Límite de cuota de Google Maps superado",
      DENIED:         "API key inválida o sin permisos de Geocoding",
      INVALID:        "Solicitud inválida a la API de Geocoding",
      UNKNOWN:        `Error desconocido de la API: ${data.status}`,
    }
    throw new Error(`[GOparty/geocoding] ${messages[code]}`)
  }

  return data.results
}

// ─── API pública ───────────────────────────────────────────────────────────────

/**
 * Convierte una dirección de texto a coordenadas (geocodificación directa).
 *
 * @returns `GeocoderResult` si se encontró, `null` si no existe la dirección.
 * @throws  Si hay error de API, cuota agotada o key inválida.
 *
 * @example
 * const result = await geocodeAddress("Av. Venustiano Carranza 100, SLP")
 * if (!result) return // dirección no encontrada
 * const { lat, lng } = result
 */
export async function geocodeAddress(
  address: string
): Promise<GeocoderResult | null> {
  const normalized = address.toLowerCase().trim()
  if (!normalized) return null

  const cacheKey = `fwd:${normalized}`
  const cached = cache.get(cacheKey)
  if (cached) return cached

  const results = await fetchGeocoding({
    address:    normalized,
    components: "country:MX",
  })

  if (!results) return null

  const result: GeocoderResult = {
    lat:              results[0].geometry.location.lat,
    lng:              results[0].geometry.location.lng,
    formattedAddress: results[0].formatted_address,
  }

  cacheSet(cacheKey, result)
  return result
}

/**
 * Convierte coordenadas a dirección (geocodificación inversa).
 * Útil cuando el propietario coloca un pin en el mapa manualmente.
 *
 * @returns `GeocoderResult` si se encontró, `null` si no hay dirección cercana.
 * @throws  Si hay error de API, cuota agotada o key inválida.
 *
 * @example
 * const result = await reverseGeocode(22.1565, -100.9855)
 * if (!result) return
 * setValue("direccion", result.formattedAddress)
 */
export async function reverseGeocode(
  lat: number,
  lng: number
): Promise<GeocoderResult | null> {
  // Redondear a 6 decimales (~11cm de precisión) para maximizar hits de cache
  const cacheKey = `rev:${lat.toFixed(6)},${lng.toFixed(6)}`
  const cached = cache.get(cacheKey)
  if (cached) return cached

  const results = await fetchGeocoding({
    latlng:      `${lat},${lng}`,
    result_type: "street_address",
  })

  if (!results) return null

  const result: GeocoderResult = {
    lat:              results[0].geometry.location.lat,
    lng:              results[0].geometry.location.lng,
    formattedAddress: results[0].formatted_address,
  }

  cacheSet(cacheKey, result)
  return result
}

/** Lee el tamaño actual del cache (útil para tests y monitoreo). */
export function getGeocachSize(): number {
  return cache.size
}
