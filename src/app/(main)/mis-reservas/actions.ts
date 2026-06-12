"use server"

import { redirect } from "next/navigation"
import { revalidatePath } from "next/cache"
import { createClient } from "@/lib/supabase/server"

export async function cancelarMiReserva(formData: FormData) {
  const id = formData.get("id") as string

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return

  // Solo se puede cancelar si la reserva pertenece al cliente y está pendiente_pago
  const { data: reserva } = await supabase
    .from("reservas")
    .select("id, estado")
    .eq("id", id)
    .eq("cliente_id", user.id)
    .single()

  const r = reserva as unknown as { id: string; estado: string } | null
  if (!r || r.estado !== "pendiente_pago") return

  await supabase
    .from("reservas")
    .update({ estado: "cancelada" } as Record<string, unknown>)
    .eq("id", id)

  revalidatePath("/mis-reservas")
  redirect("/mis-reservas")
}
