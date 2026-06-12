import { z } from "zod"

export const SalonSchema = z.object({
  nombre: z
    .string()
    .min(3, "Mínimo 3 caracteres")
    .max(100, "Máximo 100 caracteres")
    .trim(),
  descripcion: z.string().max(1000, "Máximo 1000 caracteres").trim(),
  precio_base: z
    .number({ message: "Ingresa un monto válido" })
    .min(100, "Mínimo $100 MXN")
    .max(500_000, "Máximo $500,000 MXN"),
  capacidad_maxima: z
    .number({ message: "Ingresa un número válido" })
    .int("Debe ser un número entero")
    .min(10, "Mínimo 10 personas")
    .max(5000, "Máximo 5000 personas"),
  ciudad: z.string().min(2, "Ingresa la ciudad").trim(),
  colonia: z.string().trim(),
  direccion: z.string().trim(),
  tipos_evento_ids: z.array(z.string()),
  servicio_ids: z.array(z.string()),
})

export type SalonFormData = z.infer<typeof SalonSchema>

export type ActionResult =
  | { success: true }
  | { success: false; error: string }
