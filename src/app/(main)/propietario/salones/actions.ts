"use server"

import { redirect } from "next/navigation"
import { revalidatePath } from "next/cache"
import { createClient } from "@/lib/supabase/server"
import { SalonSchema, type SalonFormData, type ActionResult } from "@/lib/validations/salon"

// ── Helpers ────────────────────────────────────────────────────────────────────

function slugify(text: string) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/[\s-]+/g, "-")
    .trim()
}

async function getAuthUser() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  return { supabase, user }
}

// ── Crear salón ────────────────────────────────────────────────────────────────

export async function crearSalon(data: SalonFormData): Promise<ActionResult> {
  const parsed = SalonSchema.safeParse(data)
  if (!parsed.success) return { success: false, error: "Datos inválidos. Revisa el formulario." }

  const { supabase, user } = await getAuthUser()
  if (!user) return { success: false, error: "No autenticado" }

  const { nombre, descripcion, precio_base, capacidad_maxima, ciudad, colonia, direccion, tipos_evento_ids, servicio_ids } = parsed.data

  const slug = `${slugify(nombre)}-${Date.now().toString(36)}`

  const { data: salon, error: salonError } = await supabase
    .from("salones")
    .insert({
      nombre,
      slug,
      descripcion: descripcion || null,
      precio_base,
      capacidad_maxima,
      ciudad,
      colonia: colonia || null,
      direccion: direccion || null,
      propietario_id: user.id,
      estado: "activo",
    })
    .select("id")
    .single()

  if (salonError || !salon) {
    return { success: false, error: salonError?.message ?? "Error al crear el salón" }
  }

  const salonId = (salon as unknown as { id: string }).id

  if (tipos_evento_ids.length > 0) {
    await supabase
      .from("salon_tipos_evento")
      .insert(tipos_evento_ids.map((tipo_id) => ({ salon_id: salonId, tipo_id })))
  }

  if (servicio_ids.length > 0) {
    await supabase
      .from("salon_servicios")
      .insert(servicio_ids.map((servicio_id) => ({ salon_id: salonId, servicio_id })))
  }

  revalidatePath("/propietario/salones")
  return { success: true }
}

// ── Actualizar salón ───────────────────────────────────────────────────────────

export async function actualizarSalon(
  salonId: string,
  data: SalonFormData
): Promise<ActionResult> {
  const parsed = SalonSchema.safeParse(data)
  if (!parsed.success) return { success: false, error: "Datos inválidos. Revisa el formulario." }

  const { supabase, user } = await getAuthUser()
  if (!user) return { success: false, error: "No autenticado" }

  const { nombre, descripcion, precio_base, capacidad_maxima, ciudad, colonia, direccion, tipos_evento_ids, servicio_ids } = parsed.data

  const { error: updateError } = await supabase
    .from("salones")
    .update({
      nombre,
      descripcion: descripcion || null,
      precio_base,
      capacidad_maxima,
      ciudad,
      colonia: colonia || null,
      direccion: direccion || null,
    })
    .eq("id", salonId)
    .eq("propietario_id", user.id)

  if (updateError) return { success: false, error: updateError.message }

  // Reemplazar tipos
  await supabase.from("salon_tipos_evento").delete().eq("salon_id", salonId)
  if (tipos_evento_ids.length > 0) {
    await supabase
      .from("salon_tipos_evento")
      .insert(tipos_evento_ids.map((tipo_id) => ({ salon_id: salonId, tipo_id })))
  }

  // Reemplazar servicios
  await supabase.from("salon_servicios").delete().eq("salon_id", salonId)
  if (servicio_ids.length > 0) {
    await supabase
      .from("salon_servicios")
      .insert(servicio_ids.map((servicio_id) => ({ salon_id: salonId, servicio_id })))
  }

  revalidatePath("/propietario/salones")
  revalidatePath(`/salones/${salonId}`)
  return { success: true }
}

// ── Toggle estado (formulario nativo, sin JS) ──────────────────────────────────

export async function toggleEstadoSalon(formData: FormData) {
  const id = formData.get("id") as string
  const estadoActual = formData.get("estado") as string

  const { supabase, user } = await getAuthUser()
  if (!user) return

  const nuevoEstado = estadoActual === "activo" ? "inactivo" : "activo"

  await supabase
    .from("salones")
    .update({ estado: nuevoEstado })
    .eq("id", id)
    .eq("propietario_id", user.id)

  revalidatePath("/propietario/salones")
}

// ── Eliminar salón ─────────────────────────────────────────────────────────────

export async function eliminarSalon(formData: FormData) {
  const id = formData.get("id") as string

  const { supabase, user } = await getAuthUser()
  if (!user) return

  await supabase
    .from("salones")
    .delete()
    .eq("id", id)
    .eq("propietario_id", user.id)

  revalidatePath("/propietario/salones")
  redirect("/propietario/salones")
}
