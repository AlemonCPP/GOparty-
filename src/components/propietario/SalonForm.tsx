"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { useForm, Controller } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { Loader2, CheckSquare, Square } from "lucide-react"
import { SalonSchema, type SalonFormData, type ActionResult } from "@/lib/validations/salon"
import { cn } from "@/lib/utils"

type TipoEvento = { id: string; nombre: string; slug: string }
type Servicio   = { id: string; nombre: string }

type Props = {
  tipos:          TipoEvento[]
  servicios:      Servicio[]
  defaultValues?: Partial<SalonFormData>
  action:         (data: SalonFormData) => Promise<ActionResult>
  submitLabel:    string
  cancelHref:     string
}

// ── Primitivos de UI ───────────────────────────────────────────────────────────

const inputClass = [
  "w-full bg-white border border-goparty-border rounded-xl px-3 py-2.5 text-sm",
  "text-goparty-midnight placeholder:text-goparty-text-secondary",
  "focus:outline-none focus:ring-2 focus:ring-goparty-primary/20 focus:border-goparty-primary",
  "transition-colors",
].join(" ")

const errorClass = "text-xs text-red-600 mt-1"

function Field({
  label,
  required,
  error,
  children,
}: {
  label: string
  required?: boolean
  error?: string
  children: React.ReactNode
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-goparty-midnight mb-1.5">
        {label}
        {required && <span className="text-red-500 ml-0.5">*</span>}
      </label>
      {children}
      {error && <p className={errorClass}>{error}</p>}
    </div>
  )
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="text-sm font-bold text-goparty-midnight pb-3 border-b border-goparty-border">
      {children}
    </h3>
  )
}

// ── Componente principal ───────────────────────────────────────────────────────

export function SalonForm({
  tipos,
  servicios,
  defaultValues,
  action,
  submitLabel,
  cancelHref,
}: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [serverError, setServerError] = useState<string | null>(null)

  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<SalonFormData>({
    resolver: zodResolver(SalonSchema),
    defaultValues: {
      nombre:             "",
      descripcion:        "",
      precio_base:        0,
      capacidad_maxima:   50,
      ciudad:             "San Luis Potosí",
      colonia:            "",
      direccion:          "",
      tipos_evento_ids:   [],
      servicio_ids:       [],
      ...defaultValues,
    },
  })

  const tiposSeleccionados  = watch("tipos_evento_ids")
  const serviciosSeleccionados = watch("servicio_ids")

  function toggleTipo(id: string) {
    const curr = tiposSeleccionados ?? []
    setValue(
      "tipos_evento_ids",
      curr.includes(id) ? curr.filter((x) => x !== id) : [...curr, id],
      { shouldValidate: false }
    )
  }

  function toggleServicio(id: string) {
    const curr = serviciosSeleccionados ?? []
    setValue(
      "servicio_ids",
      curr.includes(id) ? curr.filter((x) => x !== id) : [...curr, id],
      { shouldValidate: false }
    )
  }

  const onSubmit = handleSubmit((data) => {
    setServerError(null)
    startTransition(async () => {
      const result = await action(data)
      if (!result.success) {
        setServerError(result.error)
      } else {
        router.push(cancelHref)
        router.refresh()
      }
    })
  })

  return (
    <form onSubmit={onSubmit} className="space-y-8">
      {/* ── Información básica ─────────────────────────────────── */}
      <section className="space-y-5">
        <SectionTitle>Información básica</SectionTitle>

        <Field label="Nombre del salón" required error={errors.nombre?.message}>
          <input
            {...register("nombre")}
            placeholder="Ej. Salón Jardines del Edén"
            className={cn(inputClass, errors.nombre && "border-red-400")}
          />
        </Field>

        <Field label="Descripción" error={errors.descripcion?.message}>
          <textarea
            {...register("descripcion")}
            rows={4}
            placeholder="Describe tu salón: amenidades, ambiente, qué lo hace especial..."
            className={cn(inputClass, "resize-none", errors.descripcion && "border-red-400")}
          />
        </Field>
      </section>

      {/* ── Detalles ───────────────────────────────────────────── */}
      <section className="space-y-5">
        <SectionTitle>Precio y capacidad</SectionTitle>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Precio base (MXN)" required error={errors.precio_base?.message}>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-goparty-text-secondary pointer-events-none">
                $
              </span>
              <input
                {...register("precio_base", { valueAsNumber: true })}
                type="number"
                min={100}
                step={50}
                placeholder="5000"
                className={cn(inputClass, "pl-7", errors.precio_base && "border-red-400")}
              />
            </div>
          </Field>

          <Field label="Capacidad máxima" required error={errors.capacidad_maxima?.message}>
            <div className="relative">
              <input
                {...register("capacidad_maxima", { valueAsNumber: true })}
                type="number"
                min={10}
                placeholder="150"
                className={cn(inputClass, "pr-16", errors.capacidad_maxima && "border-red-400")}
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-goparty-text-secondary pointer-events-none">
                personas
              </span>
            </div>
          </Field>
        </div>
      </section>

      {/* ── Ubicación ──────────────────────────────────────────── */}
      <section className="space-y-5">
        <SectionTitle>Ubicación</SectionTitle>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Ciudad" required error={errors.ciudad?.message}>
            <input
              {...register("ciudad")}
              placeholder="San Luis Potosí"
              className={cn(inputClass, errors.ciudad && "border-red-400")}
            />
          </Field>

          <Field label="Colonia" error={errors.colonia?.message}>
            <input
              {...register("colonia")}
              placeholder="Ej. Jardines de San Francisco"
              className={cn(inputClass, errors.colonia && "border-red-400")}
            />
          </Field>
        </div>

        <Field label="Dirección completa" error={errors.direccion?.message}>
          <input
            {...register("direccion")}
            placeholder="Calle, número, referencias..."
            className={cn(inputClass, errors.direccion && "border-red-400")}
          />
        </Field>
      </section>

      {/* ── Tipos de evento ────────────────────────────────────── */}
      {tipos.length > 0 && (
        <section className="space-y-4">
          <SectionTitle>Tipos de evento que admites</SectionTitle>
          <Controller
            control={control}
            name="tipos_evento_ids"
            render={() => (
              <div className="flex flex-wrap gap-2">
                {tipos.map((t) => {
                  const active = (tiposSeleccionados ?? []).includes(t.id)
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => toggleTipo(t.id)}
                      className={cn(
                        "px-3.5 py-2 text-sm font-medium rounded-full border transition-colors",
                        active
                          ? "bg-goparty-primary text-white border-goparty-primary"
                          : "bg-white text-goparty-midnight border-goparty-border hover:border-goparty-primary hover:text-goparty-primary"
                      )}
                    >
                      {t.nombre}
                    </button>
                  )
                })}
              </div>
            )}
          />
        </section>
      )}

      {/* ── Servicios ──────────────────────────────────────────── */}
      {servicios.length > 0 && (
        <section className="space-y-4">
          <SectionTitle>Servicios incluidos</SectionTitle>
          <Controller
            control={control}
            name="servicio_ids"
            render={() => (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-y-2.5 gap-x-4">
                {servicios.map((s) => {
                  const checked = (serviciosSeleccionados ?? []).includes(s.id)
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => toggleServicio(s.id)}
                      className="flex items-center gap-2.5 text-sm text-goparty-midnight text-left"
                    >
                      {checked ? (
                        <CheckSquare className="h-4 w-4 shrink-0 text-goparty-primary" />
                      ) : (
                        <Square className="h-4 w-4 shrink-0 text-goparty-text-secondary" />
                      )}
                      {s.nombre}
                    </button>
                  )
                })}
              </div>
            )}
          />
        </section>
      )}

      {/* ── Error global ───────────────────────────────────────── */}
      {serverError && (
        <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
          {serverError}
        </p>
      )}

      {/* ── Acciones ───────────────────────────────────────────── */}
      <div className="flex items-center gap-3 pt-2">
        <button
          type="submit"
          disabled={isPending}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-goparty-primary hover:bg-goparty-primary-dark disabled:opacity-60 disabled:cursor-not-allowed rounded-[10px] transition-colors"
        >
          {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
          {submitLabel}
        </button>
        <a
          href={cancelHref}
          className="px-4 py-2.5 text-sm font-semibold text-goparty-midnight hover:bg-goparty-muted rounded-[10px] transition-colors"
        >
          Cancelar
        </a>
      </div>
    </form>
  )
}
