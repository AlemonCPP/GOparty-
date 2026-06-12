"use server"

import { revalidatePath } from "next/cache"
import { createClient } from "@/lib/supabase/server"

type EstadoReserva = "pendiente_pago" | "confirmada" | "completada" | "cancelada" | "reembolsada"

async function getAuthUser() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  return { supabase, user }
}

// Devuelve los salon_ids del propietario para validar acceso
async function getPropietarioSalonIds(supabase: Awaited<ReturnType<typeof createClient>>, userId: string) {
  const { data } = await supabase
    .from("salones")
    .select("id")
    .eq("propietario_id", userId)
  return ((data as unknown as { id: string }[]) ?? []).map((s) => s.id)
}

async function cambiarEstadoReserva(
  id: string,
  nuevoEstado: EstadoReserva,
  estadosPermitidos: EstadoReserva[]
) {
  const { supabase, user } = await getAuthUser()
  if (!user) return { error: "No autenticado" }

  const salonIds = await getPropietarioSalonIds(supabase, user.id)
  if (salonIds.length === 0) return { error: "Sin salones" }

  // Verificar que la reserva pertenece a este propietario y tiene estado válido
  const { data: reserva } = await supabase
    .from("reservas")
    .select("id, estado")
    .eq("id", id)
    .in("salon_id", salonIds)
    .single()

  const r = reserva as unknown as { id: string; estado: EstadoReserva } | null
  if (!r) return { error: "Reserva no encontrada" }
  if (!estadosPermitidos.includes(r.estado)) {
    return { error: `No se puede cambiar el estado desde "${r.estado}"` }
  }

  const { error } = await supabase
    .from("reservas")
    .update({ estado: nuevoEstado } as Record<string, unknown>)
    .eq("id", id)

  if (error) return { error: error.message }

  revalidatePath("/propietario/reservas")
  revalidatePath(`/propietario/reservas/${id}`)
  return { success: true }
}

export async function confirmarReserva(formData: FormData) {
  const id = formData.get("id") as string
  await cambiarEstadoReserva(id, "confirmada", ["pendiente_pago"])
  revalidatePath("/propietario/reservas")
}

export async function cancelarReserva(formData: FormData) {
  const id = formData.get("id") as string
  await cambiarEstadoReserva(id, "cancelada", ["pendiente_pago", "confirmada"])
  revalidatePath("/propietario/reservas")
}

export async function marcarCompletada(formData: FormData) {
  const id = formData.get("id") as string
  await cambiarEstadoReserva(id, "completada", ["confirmada"])
  revalidatePath("/propietario/reservas")
}
