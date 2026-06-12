"use client"

import { useSearchParams, useRouter } from "next/navigation"
import { useState, useEffect, useCallback } from "react"
import { SlidersHorizontal, X } from "lucide-react"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { TIPOS_EVENTO } from "@/types/salones"

const PERSONAS_OPTIONS = [
  { label: "Cualquiera", value: "" },
  { label: "50+",  value: "50" },
  { label: "100+", value: "100" },
  { label: "200+", value: "200" },
  { label: "300+", value: "300" },
]

const ORDEN_OPTIONS = [
  { label: "Más relevantes",          value: "relevancia" },
  { label: "Precio: menor a mayor",   value: "precio_asc" },
  { label: "Precio: mayor a menor",   value: "precio_desc" },
  { label: "Mejor calificados",       value: "calificacion" },
]

// ── Hook compartido ────────────────────────────────────────────────────────────

function useFilters() {
  const searchParams = useSearchParams()
  const router = useRouter()

  const tipo       = searchParams.get("tipo")       ?? ""
  const precioMin  = searchParams.get("precio_min") ?? ""
  const precioMax  = searchParams.get("precio_max") ?? ""
  const personas   = searchParams.get("personas")   ?? ""
  const fecha      = searchParams.get("fecha")      ?? ""

  const activeCount = [tipo, precioMin, precioMax, personas].filter(Boolean).length

  const setParam = useCallback(
    (key: string, value: string | null) => {
      const current = new URLSearchParams(Array.from(searchParams.entries()))
      if (!value) {
        current.delete(key)
      } else {
        current.set(key, value)
      }
      current.delete("pagina")
      const qs = current.toString()
      router.push(`/salones${qs ? `?${qs}` : ""}`, { scroll: false })
    },
    [searchParams, router]
  )

  const clearAll = useCallback(() => {
    // Preserve fecha if present (comes from SearchBar)
    const p = new URLSearchParams()
    if (fecha) p.set("fecha", fecha)
    const qs = p.toString()
    router.push(`/salones${qs ? `?${qs}` : ""}`, { scroll: false })
  }, [router, fecha])

  return { tipo, precioMin, precioMax, personas, fecha, activeCount, setParam, clearAll }
}

// ── Contenido de los filtros ───────────────────────────────────────────────────

function FiltersContent() {
  const { tipo, precioMin, precioMax, personas, activeCount, setParam, clearAll } = useFilters()

  // Estado local para precio (se actualiza al salir del campo)
  const [localMin, setLocalMin] = useState(precioMin)
  const [localMax, setLocalMax] = useState(precioMax)

  // Sincronizar estado local si el URL cambia desde fuera (ej. "Limpiar filtros")
  useEffect(() => { setLocalMin(precioMin) }, [precioMin])
  useEffect(() => { setLocalMax(precioMax) }, [precioMax])

  const handlePrecioBlur = () => {
    if (localMin !== precioMin) setParam("precio_min", localMin || null)
    if (localMax !== precioMax) setParam("precio_max", localMax || null)
  }

  return (
    <div className="space-y-6">
      {activeCount > 0 && (
        <button
          onClick={clearAll}
          className="flex items-center gap-1.5 text-xs font-semibold text-goparty-primary hover:underline"
        >
          <X className="h-3 w-3" />
          Limpiar filtros ({activeCount})
        </button>
      )}

      {/* Tipo de evento */}
      <div>
        <h3 className="text-sm font-semibold text-goparty-midnight mb-3">Tipo de evento</h3>
        <div className="flex flex-wrap gap-2">
          {TIPOS_EVENTO.map(({ value, label }) => (
            <button
              key={value}
              onClick={() => setParam("tipo", tipo === value ? null : value)}
              className={`px-3 py-1.5 text-xs font-medium rounded-full border transition-colors ${
                tipo === value
                  ? "bg-goparty-primary text-white border-goparty-primary"
                  : "bg-white text-goparty-midnight border-goparty-border hover:border-goparty-primary/50 hover:bg-goparty-muted"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Precio */}
      <div>
        <h3 className="text-sm font-semibold text-goparty-midnight mb-3">Precio por evento</h3>
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-goparty-text-secondary pointer-events-none">
              $
            </span>
            <input
              type="number"
              min={0}
              placeholder="Mínimo"
              value={localMin}
              onChange={(e) => setLocalMin(e.target.value)}
              onBlur={handlePrecioBlur}
              className="w-full pl-6 pr-2 py-2 text-sm border border-goparty-border rounded-lg focus:outline-none focus:ring-2 focus:ring-goparty-primary/20 focus:border-goparty-primary"
            />
          </div>
          <span className="text-xs text-goparty-text-secondary shrink-0">—</span>
          <div className="relative flex-1">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-goparty-text-secondary pointer-events-none">
              $
            </span>
            <input
              type="number"
              min={0}
              placeholder="Máximo"
              value={localMax}
              onChange={(e) => setLocalMax(e.target.value)}
              onBlur={handlePrecioBlur}
              className="w-full pl-6 pr-2 py-2 text-sm border border-goparty-border rounded-lg focus:outline-none focus:ring-2 focus:ring-goparty-primary/20 focus:border-goparty-primary"
            />
          </div>
        </div>
      </div>

      {/* Personas / capacidad */}
      <div>
        <h3 className="text-sm font-semibold text-goparty-midnight mb-3">Capacidad mínima</h3>
        <div className="flex flex-wrap gap-2">
          {PERSONAS_OPTIONS.map(({ value, label }) => (
            <button
              key={label}
              onClick={() => setParam("personas", value || null)}
              className={`px-3 py-1.5 text-xs font-medium rounded-full border transition-colors ${
                personas === value
                  ? "bg-goparty-primary text-white border-goparty-primary"
                  : "bg-white text-goparty-midnight border-goparty-border hover:border-goparty-primary/50 hover:bg-goparty-muted"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

// ── Sidebar desktop ────────────────────────────────────────────────────────────

export function FiltrosSidebar() {
  return (
    <aside className="hidden lg:block w-64 xl:w-72 shrink-0">
      <div className="sticky top-[85px] bg-white rounded-2xl border border-goparty-border p-5">
        <h2 className="text-sm font-bold text-goparty-midnight mb-5">Filtros</h2>
        <FiltersContent />
      </div>
    </aside>
  )
}

// ── Botón + Sheet móvil ────────────────────────────────────────────────────────

export function FiltrosMobileButton() {
  const { activeCount } = useFilters()

  return (
    <Sheet>
      <SheetTrigger className="lg:hidden flex items-center gap-2 px-4 py-2 rounded-[10px] border border-goparty-border text-sm font-semibold text-goparty-midnight hover:bg-goparty-muted transition-colors">
        <SlidersHorizontal className="h-4 w-4" />
        Filtros
        {activeCount > 0 && (
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-goparty-primary text-white text-[10px] font-bold">
            {activeCount}
          </span>
        )}
      </SheetTrigger>
      <SheetContent side="bottom" className="h-[80vh] rounded-t-2xl flex flex-col">
        <SheetHeader className="pb-4 border-b border-goparty-border shrink-0">
          <SheetTitle className="text-base font-bold text-goparty-midnight text-left">
            Filtros
          </SheetTitle>
        </SheetHeader>
        <div className="flex-1 overflow-y-auto py-5 px-1">
          <FiltersContent />
        </div>
      </SheetContent>
    </Sheet>
  )
}

// ── Selector de orden ──────────────────────────────────────────────────────────

export function OrdenSelect() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const orden = searchParams.get("orden") ?? "relevancia"

  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const current = new URLSearchParams(Array.from(searchParams.entries()))
    current.set("orden", e.target.value)
    current.delete("pagina")
    router.push(`/salones?${current.toString()}`, { scroll: false })
  }

  return (
    <select
      value={orden}
      onChange={handleChange}
      className="text-sm font-medium text-goparty-midnight border border-goparty-border rounded-[10px] px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-goparty-primary/20 focus:border-goparty-primary cursor-pointer"
    >
      {ORDEN_OPTIONS.map(({ value, label }) => (
        <option key={value} value={value}>{label}</option>
      ))}
    </select>
  )
}
