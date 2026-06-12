"use client"

import { useState } from "react"
import Image from "next/image"
import { ChevronLeft, ChevronRight } from "lucide-react"

type Foto = { url: string; orden: number }

type Props = {
  fotos: Foto[]
  nombre: string
}

export function GaleriaFotos({ fotos, nombre }: Props) {
  const sorted = [...fotos].sort((a, b) => a.orden - b.orden)
  const [mobileIdx, setMobileIdx] = useState(0)

  // Sin fotos: placeholder con gradiente
  if (sorted.length === 0) {
    return (
      <div
        className="w-full h-64 sm:h-72 md:h-[440px] rounded-2xl flex items-center justify-center text-5xl"
        style={{ background: "linear-gradient(135deg, #eff5fb 0%, #c5ebff 60%, #bae6fd 100%)" }}
        aria-hidden="true"
      >
        🎉
      </div>
    )
  }

  const total   = sorted.length
  const main    = sorted[0]
  const thumbs  = sorted.slice(1, 3) // máximo 2 miniaturas en desktop
  const hasMore = total > 3

  return (
    <>
      {/* ── Móvil: una foto con flechas ─────────────────────────── */}
      <div className="relative md:hidden h-64 sm:h-72 rounded-2xl overflow-hidden bg-goparty-muted">
        <Image
          src={sorted[mobileIdx].url}
          alt={`${nombre} — foto ${mobileIdx + 1}`}
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />

        {total > 1 && (
          <>
            <button
              onClick={() => setMobileIdx((i) => (i - 1 + total) % total)}
              className="absolute left-3 top-1/2 -translate-y-1/2 h-8 w-8 rounded-full bg-white/80 backdrop-blur-sm flex items-center justify-center shadow-sm hover:bg-white transition-colors"
              aria-label="Foto anterior"
            >
              <ChevronLeft className="h-4 w-4 text-goparty-midnight" />
            </button>
            <button
              onClick={() => setMobileIdx((i) => (i + 1) % total)}
              className="absolute right-3 top-1/2 -translate-y-1/2 h-8 w-8 rounded-full bg-white/80 backdrop-blur-sm flex items-center justify-center shadow-sm hover:bg-white transition-colors"
              aria-label="Foto siguiente"
            >
              <ChevronRight className="h-4 w-4 text-goparty-midnight" />
            </button>
            <span className="absolute bottom-3 right-3 bg-black/50 text-white text-xs font-semibold px-2.5 py-1 rounded-full">
              {mobileIdx + 1} / {total}
            </span>
          </>
        )}
      </div>

      {/* ── Desktop: grid estilo Airbnb ─────────────────────────── */}
      <div
        className={`hidden md:grid gap-2 h-[440px] rounded-2xl overflow-hidden ${
          thumbs.length === 0 ? "grid-cols-1" : "grid-cols-[3fr_2fr]"
        }`}
      >
        {/* Foto principal */}
        <div className="relative overflow-hidden">
          <Image
            src={main.url}
            alt={nombre}
            fill
            priority
            sizes="60vw"
            className="object-cover"
          />
        </div>

        {/* Miniaturas: apiladas verticalmente */}
        {thumbs.length > 0 && (
          <div className={`grid gap-2 ${thumbs.length >= 2 ? "grid-rows-2" : "grid-rows-1"}`}>
            {thumbs.map((foto, i) => {
              const isLast = i === thumbs.length - 1 && hasMore
              return (
                <div key={foto.url} className="relative overflow-hidden">
                  <Image
                    src={foto.url}
                    alt={`${nombre} — foto ${i + 2}`}
                    fill
                    sizes="25vw"
                    className="object-cover"
                  />
                  {isLast && (
                    <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                      <span className="text-white text-sm font-semibold">
                        +{total - 3} fotos
                      </span>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </>
  )
}
