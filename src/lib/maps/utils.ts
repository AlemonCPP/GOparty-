/**
 * Utilidades de mapas — funciones puras, sin dependencias de Google Maps JS.
 * Compatible con cliente y servidor.
 */

// ─── Tipos compartidos ─────────────────────────────────────────────────────────
// Definidos aquí para que tanto componentes cliente como código servidor
// los importen de un único lugar.

export type LatLng = {
  lat: number
  lng: number
}

export type BoundsLiteral = {
  north: number
  south: number
  east:  number
  west:  number
}

export type DireccionComponents = {
  calle:        string
  numero:       string
  colonia:      string
  ciudad:       string
  estado:       string
  codigoPostal: string
}

export type DireccionResult = {
  formattedAddress: string
  lat: number
  lng: number
  components: DireccionComponents
}

// ─── Constantes de SLP ─────────────────────────────────────────────────────────

export const SLP_CENTER: LatLng = { lat: 22.1565, lng: -100.9855 }

export const SLP_BOUNDS: BoundsLiteral = {
  north: 22.50,
  south: 21.80,
  east:  -100.55,
  west:  -101.45,
}

// ─── Distancia (Haversine) ─────────────────────────────────────────────────────

function toRad(deg: number): number {
  return deg * (Math.PI / 180)
}

/**
 * Calcula la distancia en kilómetros entre dos coordenadas.
 * Usa la fórmula de Haversine (superficie esférica de la Tierra).
 *
 * @example
 * const km = calculateDistance(22.15, -100.98, 22.16, -100.97) // → ~1.3
 */
export function calculateDistance(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6_371 // Radio terrestre en km
  const dLat = toRad(lat2 - lat1)
  const dLng = toRad(lng2 - lng1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

/**
 * Formatea una distancia en km a texto legible en español.
 *
 * @example
 * formatDistance(0.45)  // → "450 m"
 * formatDistance(1.27)  // → "1.3 km"
 * formatDistance(14.8)  // → "15 km"
 */
export function formatDistance(km: number): string {
  if (km < 0.001) return "menos de 1 m"
  if (km < 1)     return `${Math.round(km * 1000)} m`
  if (km < 10)    return `${km.toFixed(1)} km`
  return `${Math.round(km)} km`
}

// ─── Formateo de direcciones ───────────────────────────────────────────────────

/**
 * Formatea los componentes de una dirección en texto legible.
 *
 * @param format
 * - `"full"`   → "Av. Carranza 100, Zona Centro, San Luis Potosí, SLP 78000"
 * - `"street"` → "Av. Carranza 100, Zona Centro"
 * - `"city"`   → "San Luis Potosí, SLP"
 *
 * @example
 * formatAddress(components, "street") // → "Calle Iturbide 45, Col. Centro"
 */
export function formatAddress(
  components: DireccionComponents,
  format: "full" | "street" | "city" = "full"
): string {
  const { calle, numero, colonia, ciudad, estado, codigoPostal } = components

  const streetParts  = [calle, numero].filter(Boolean).join(" ")
  const streetBlock  = [streetParts, colonia].filter(Boolean).join(", ")
  const cityBlock    = [ciudad, estado].filter(Boolean).join(", ")
  const fullCityBlock = codigoPostal ? `${cityBlock} ${codigoPostal}` : cityBlock

  switch (format) {
    case "street":
      return streetBlock || ciudad || "Dirección no disponible"
    case "city":
      return cityBlock || "San Luis Potosí, SLP"
    case "full":
    default:
      return (
        [streetBlock, fullCityBlock].filter(Boolean).join(", ") ||
        "Dirección no disponible"
      )
  }
}

// ─── Bounds para múltiples salones ────────────────────────────────────────────

/**
 * Calcula los bounds del mapa para que quepan múltiples salones.
 * Agrega padding para que los marcadores no queden pegados al borde.
 *
 * @param salones  Arreglo de objetos con `lat` y `lng`
 * @param padding  Margen en grados (default 0.01 ≈ ~1 km)
 * @returns        `BoundsLiteral` listo para `map.fitBounds()`
 *
 * @example
 * const bounds = getBoundsFromSalones(salones)
 * mapRef.current?.fitBounds(bounds)
 */
export function getBoundsFromSalones(
  salones: LatLng[],
  padding = 0.01
): BoundsLiteral {
  if (!salones.length) return SLP_BOUNDS

  const lats = salones.map((s) => s.lat)
  const lngs = salones.map((s) => s.lng)

  const minLat = Math.min(...lats)
  const maxLat = Math.max(...lats)
  const minLng = Math.min(...lngs)
  const maxLng = Math.max(...lngs)

  // Salón único: padding fijo ~500 m para no hacer zoom excesivo
  const pad = salones.length === 1 ? 0.005 : padding

  return {
    north: maxLat + pad,
    south: minLat - pad,
    east:  maxLng + pad,
    west:  minLng - pad,
  }
}

// ─── Validación de zona de cobertura ──────────────────────────────────────────

/**
 * Verifica si unas coordenadas están dentro del área de cobertura de SLP.
 * Usar para validar que el salón registrado sea de la zona de servicio.
 *
 * @example
 * if (!isWithinSLP(lat, lng)) {
 *   setError("dirección", { message: "Solo atendemos en San Luis Potosí" })
 * }
 */
export function isWithinSLP(lat: number, lng: number): boolean {
  return (
    lat >= SLP_BOUNDS.south &&
    lat <= SLP_BOUNDS.north &&
    lng >= SLP_BOUNDS.west  &&
    lng <= SLP_BOUNDS.east
  )
}
