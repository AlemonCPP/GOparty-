"use client"

import { useRouter, useSearchParams, usePathname } from "next/navigation"
import { cn } from "@/lib/utils"

type Salon = { id: string; nombre: string }

type EstadoTab = {
  value: string
  label: string
  activeClass: string
}

const ESTADO_TABS: EstadoTab[] = [
  { value: "",                label: "Todas",          activeClass: "bg-goparty-midnight text-white" },
  { value: "pendiente_pago",  label: "Pendiente pago", activeClass: "bg-amber-500 text-white"        },
  { value: "confirmada",      label: "Confirmadas",    activeClass: "bg-emerald-600 text-white"      },
  { value: "completada",      label: "Completadas",    activeClass: "bg-slate-600 text-white"        },
  { value: "cancelada",       label: "Canceladas",     activeClass: "bg-red-600 text-white"          },
]

export function ReservasFiltros({ salones }: { salones: Salon[] }) {
  const router    = useRouter()
  const pathname  = usePathname()
  const params    = useSearchParams()

  const estadoActual = params.get("estado") ?? ""
  const salonActual  = params.get("salon") ?? ""

  function setParam(key: string, value: string) {
    const p = new URLSearchParams(params.toString())
    if (value) p.set(key, value)
    else p.delete(key)
    p.delete("pagina") // reset pagination on filter change
    router.push(`${pathname}?${p.toString()}`)
  }

  return (
    <div className="space-y-4">
      {/* Tabs de estado */}
      <div className="flex items-center gap-2 flex-wrap">
        {ESTADO_TABS.map((tab) => {
          const active = estadoActual === tab.value
          return (
            <button
              key={tab.value}
              onClick={() => setParam("estado", tab.value)}
              className={cn(
                "px-3.5 py-1.5 text-xs font-semibold rounded-full border transition-colors",
                active
                  ? tab.activeClass + " border-transparent"
                  : "bg-white text-goparty-midnight border-goparty-border hover:bg-goparty-muted"
              )}
            >
              {tab.label}
            </button>
          )
        })}
      </div>

      {/* Selector de salón (solo si tiene más de uno) */}
      {salones.length > 1 && (
        <select
          value={salonActual}
          onChange={(e) => setParam("salon", e.target.value)}
          className="text-sm text-goparty-midnight bg-white border border-goparty-border rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-goparty-primary/20 focus:border-goparty-primary"
        >
          <option value="">Todos los salones</option>
          {salones.map((s) => (
            <option key={s.id} value={s.id}>
              {s.nombre}
            </option>
          ))}
        </select>
      )}
    </div>
  )
}
