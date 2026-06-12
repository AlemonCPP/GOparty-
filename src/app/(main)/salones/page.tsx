import { Suspense } from "react"
import {
  SalonesResultados,
  SalonesResultadosSkeleton,
  type SalonesParams,
} from "@/components/salones/SalonesResultados"
import {
  FiltrosSidebar,
  FiltrosMobileButton,
  OrdenSelect,
} from "@/components/salones/FiltrosPanel"
import { SearchBar } from "@/components/search/SearchBar"

export const metadata = {
  title: "Salones para fiestas en San Luis Potosí — GOparty!",
  description:
    "Explora y filtra los mejores salones para fiestas en San Luis Potosí. Quinceañeras, bodas, fiestas infantiles y más.",
}

type PageProps = {
  searchParams: Promise<SalonesParams>
}

export default async function SalonesPage({ searchParams }: PageProps) {
  const params = await searchParams

  // Clave estable para resetear el Suspense boundary cuando cambian los filtros
  const suspenseKey = JSON.stringify(params)

  return (
    <div className="bg-goparty-bg-soft min-h-screen">
      {/* Barra de búsqueda */}
      <div className="bg-white border-b border-goparty-border py-4">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SearchBar className="mx-auto max-w-2xl" />
        </div>
      </div>

      {/* Contenido principal */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        {/* Encabezado */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div>
            <h1 className="text-xl font-bold text-goparty-midnight font-heading">
              Salones en San Luis Potosí
            </h1>
            <p className="text-sm text-goparty-text-secondary mt-0.5">
              Encuentra el espacio perfecto para tu evento
            </p>
          </div>

          {/* Sort — solo desktop */}
          <div className="hidden sm:block">
            <Suspense fallback={null}>
              <OrdenSelect />
            </Suspense>
          </div>
        </div>

        {/* Layout: sidebar + grid */}
        <div className="flex gap-7 items-start">
          {/* Sidebar desktop */}
          <Suspense fallback={null}>
            <FiltrosSidebar />
          </Suspense>

          {/* Resultados */}
          <div className="flex-1 min-w-0">
            {/* Barra móvil: filtros + sort */}
            <div className="flex items-center gap-3 mb-5 sm:mb-0 lg:hidden">
              <Suspense fallback={null}>
                <FiltrosMobileButton />
              </Suspense>
              <Suspense fallback={null}>
                <OrdenSelect />
              </Suspense>
            </div>

            {/* Grid con skeleton mientras carga */}
            <Suspense key={suspenseKey} fallback={<SalonesResultadosSkeleton />}>
              <SalonesResultados params={params} />
            </Suspense>
          </div>
        </div>
      </div>
    </div>
  )
}
