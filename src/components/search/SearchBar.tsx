"use client"

import { useState, useRef } from "react"
import { useRouter } from "next/navigation"
import { Search, ChevronDown, CalendarDays, Users } from "lucide-react"
import { cn } from "@/lib/utils"
import { TIPOS_EVENTO } from "@/types/salones"

type SearchValues = {
  tipo: string
  fecha: string
  personas: string
}

export function SearchBar({ className }: { className?: string }) {
  const router = useRouter()
  const [values, setValues] = useState<SearchValues>({
    tipo: "",
    fecha: "",
    personas: "",
  })
  const [openPanel, setOpenPanel] = useState<"tipo" | "fecha" | "personas" | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  function handleSearch() {
    const params = new URLSearchParams()
    if (values.tipo)    params.set("tipo", values.tipo)
    if (values.fecha)   params.set("fecha", values.fecha)
    if (values.personas) params.set("personas", values.personas)
    router.push(`/salones${params.size ? `?${params}` : ""}`)
  }

  function togglePanel(panel: "tipo" | "fecha" | "personas") {
    setOpenPanel(prev => (prev === panel ? null : panel))
  }

  const tipoLabel = values.tipo
    ? TIPOS_EVENTO.find(t => t.value === values.tipo)?.label ?? "Cualquiera"
    : "Cualquiera"
  const fechaLabel = values.fecha
    ? new Date(values.fecha + "T12:00:00").toLocaleDateString("es-MX", {
        day: "numeric", month: "short",
      })
    : "Cuando sea"
  const personasLabel = values.personas ? `${values.personas} personas` : "Agregar"

  return (
    <div ref={containerRef} className={cn("relative w-full max-w-2xl", className)}>
      {/* Pill container */}
      <div className="flex items-stretch bg-white rounded-full border border-goparty-border shadow-[0_2px_16px_rgba(15,24,43,0.08)] overflow-hidden">
        {/* Tipo de fiesta */}
        <button
          type="button"
          onClick={() => togglePanel("tipo")}
          className={cn(
            "flex-1 flex flex-col items-start justify-center px-5 py-3.5 text-left transition-colors min-w-0",
            "hover:bg-goparty-muted focus:outline-none",
            openPanel === "tipo" && "bg-goparty-muted"
          )}
        >
          <span className="text-[10px] font-semibold uppercase tracking-wider text-goparty-text-secondary">
            Tipo de fiesta
          </span>
          <span className={cn(
            "text-sm font-medium truncate",
            values.tipo ? "text-goparty-midnight" : "text-goparty-text-secondary"
          )}>
            {tipoLabel}
          </span>
        </button>

        <div className="w-px bg-goparty-border self-stretch my-2" />

        {/* Fecha */}
        <button
          type="button"
          onClick={() => togglePanel("fecha")}
          className={cn(
            "flex-1 flex flex-col items-start justify-center px-5 py-3.5 text-left transition-colors min-w-0",
            "hover:bg-goparty-muted focus:outline-none",
            openPanel === "fecha" && "bg-goparty-muted"
          )}
        >
          <span className="text-[10px] font-semibold uppercase tracking-wider text-goparty-text-secondary">
            Fecha
          </span>
          <span className={cn(
            "text-sm font-medium",
            values.fecha ? "text-goparty-midnight" : "text-goparty-text-secondary"
          )}>
            {fechaLabel}
          </span>
        </button>

        <div className="w-px bg-goparty-border self-stretch my-2" />

        {/* Personas */}
        <button
          type="button"
          onClick={() => togglePanel("personas")}
          className={cn(
            "flex-1 flex flex-col items-start justify-center px-5 py-3.5 text-left transition-colors min-w-0",
            "hover:bg-goparty-muted focus:outline-none",
            openPanel === "personas" && "bg-goparty-muted"
          )}
        >
          <span className="text-[10px] font-semibold uppercase tracking-wider text-goparty-text-secondary">
            Personas
          </span>
          <span className={cn(
            "text-sm font-medium",
            values.personas ? "text-goparty-midnight" : "text-goparty-text-secondary"
          )}>
            {personasLabel}
          </span>
        </button>

        {/* Botón buscar */}
        <div className="flex items-center pr-2 pl-1">
          <button
            type="button"
            onClick={handleSearch}
            className="flex items-center gap-2 bg-goparty-primary hover:bg-goparty-primary-dark text-white font-semibold text-sm px-5 py-3 rounded-full transition-colors"
            aria-label="Buscar salones"
          >
            <Search className="h-4 w-4" />
            <span className="hidden sm:inline">Buscar</span>
          </button>
        </div>
      </div>

      {/* Panel desplegable */}
      {openPanel && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl border border-goparty-border shadow-[0_8px_32px_rgba(15,24,43,0.12)] p-4 z-50">
          {openPanel === "tipo" && (
            <div className="grid grid-cols-2 gap-2">
              {TIPOS_EVENTO.map(t => (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => { setValues(v => ({ ...v, tipo: t.value })); setOpenPanel(null) }}
                  className={cn(
                    "text-left px-3 py-2.5 text-sm rounded-xl transition-colors",
                    values.tipo === t.value
                      ? "bg-goparty-primary text-white font-medium"
                      : "hover:bg-goparty-muted text-goparty-midnight"
                  )}
                >
                  {t.label}
                </button>
              ))}
            </div>
          )}

          {openPanel === "fecha" && (
            <div>
              <label className="block text-xs font-semibold text-goparty-text-secondary mb-2 uppercase tracking-wider">
                Selecciona la fecha
              </label>
              <input
                type="date"
                value={values.fecha}
                min={new Date().toISOString().split("T")[0]}
                onChange={e => { setValues(v => ({ ...v, fecha: e.target.value })); setOpenPanel(null) }}
                className="w-full rounded-xl border border-goparty-border px-3 py-2.5 text-sm text-goparty-midnight focus:outline-none focus:border-goparty-primary"
              />
            </div>
          )}

          {openPanel === "personas" && (
            <div>
              <label className="block text-xs font-semibold text-goparty-text-secondary mb-2 uppercase tracking-wider">
                ¿Cuántas personas?
              </label>
              <input
                type="number"
                placeholder="Ej: 150"
                min={1}
                max={2000}
                value={values.personas}
                onChange={e => setValues(v => ({ ...v, personas: e.target.value }))}
                onKeyDown={e => e.key === "Enter" && setOpenPanel(null)}
                className="w-full rounded-xl border border-goparty-border px-3 py-2.5 text-sm text-goparty-midnight focus:outline-none focus:border-goparty-primary"
              />
              <button
                type="button"
                onClick={() => setOpenPanel(null)}
                className="mt-2 w-full bg-goparty-primary text-white text-sm font-semibold py-2 rounded-xl hover:bg-goparty-primary-dark transition-colors"
              >
                Aplicar
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
