import { Star } from "lucide-react"

export const metadata = { title: "Reseñas | GOparty!" }

export default function ResenasPage() {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-24 text-center">
      <Star className="h-10 w-10 text-goparty-warning" />
      <h1 className="font-heading text-2xl font-extrabold text-goparty-midnight">
        Reseñas de tus salones
      </h1>
      <p className="max-w-sm text-sm text-goparty-text-secondary">
        Aquí verás las reseñas que tus clientes dejen después de sus eventos.
        Esta sección estará disponible muy pronto.
      </p>
    </div>
  )
}
