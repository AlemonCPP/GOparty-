# Auditoría Completa GOparty! — 11 de junio de 2026

> **Alcance y limitaciones**: Esta auditoría cubre el 100% del código frontend y lo que la API REST
> de Supabase permite ver con la anon key. El MCP de Supabase se agregó a `.mcp.json` pero **no está
> cargado en esta sesión** (requiere reiniciar Claude Code y autenticar con `/mcp`). Por lo tanto
> NO se pudo verificar directamente: triggers, funciones, políticas RLS exactas, índices, foreign
> keys, configuración de Realtime ni usuarios huérfanos en `auth.users`. Esos puntos están marcados
> como ⚠️ NO VERIFICADO y son la primera tarea de la próxima sesión.

---

## Resumen Ejecutivo

El proyecto está **estructuralmente sano y más avanzado de lo que CLAUDE.md refleja**: el frontend
tiene 20 rutas compiladas sin errores de TypeScript, el design system está calibrado contra la
maqueta, la autenticación por email funciona, y los paneles de propietario y cliente (dashboard,
CRUD de salones, gestión de reservas, mis-reservas) están completos a nivel de UI y queries.
La base de datos tiene las 18 tablas esperadas.

Sin embargo, hay **tres bloqueos críticos que impiden usar la plataforma de punta a punta**:
(1) los catálogos `tipos_evento` y `servicios` están **vacíos** — el formulario de crear salón
renderiza secciones sin opciones; (2) el Navbar enlaza 3 veces a una ruta que **no existe**
(`/propietario/nuevo-salon`); y (3) el formulario de salones **no tiene subida de fotos**, por lo
que todo salón creado queda sin galería. Además, el flujo central del negocio —**crear una
reserva**— no existe todavía: hay UI para ver y gestionar reservas, pero ningún formulario ni
action para crearlas, ni integración de pago.

En seguridad el proyecto está bien encaminado (no hay service_role en código cliente, `.env.local`
ignorado por git, validación Zod en el form de salones), con una excepción importante: la tabla
`profiles` es **legible por usuarios anónimos incluyendo la columna `telefono`**, lo cual es una
fuga de datos personales que hay que cerrar con RLS.

---

## ✅ Lo que funciona bien

- **Build limpio**: 20 rutas, `tsc` sin errores, sin `any` en el código revisado.
- **Las 18 tablas de CLAUDE.md existen** en Supabase (verificado vía REST: todas responden HTTP 200).
- **Clientes Supabase correctos**: `client.ts` (browser), `server.ts` (cookies + try/catch para Server Components), `middleware.ts` (patrón oficial `updateSession`, con el comentario de no meter lógica entre `createServerClient` y `getUser()`).
- **`proxy.ts` correcto para Next 16**: protege `/mis-reservas`, `/mensajes`, `/favoritos`, `/propietario`, `/admin` con `?next=`; expulsa usuarios autenticados de `/login` y `/registro`; matcher excluye estáticos.
- **Flujo auth completo**: login email + Google OAuth, registro con selección de rol, callback PKCE que además maneja recovery y redirige por rol, recuperación de contraseña end-to-end (`/recuperar-contrasena` → email → `/auth/reset-password`).
- **Fallback de perfil**: `propietario/layout.tsx` crea el perfil desde `user_metadata` si el trigger de BD no corrió (verificado funcionando: el perfil "Alejandro" existe con rol `propietario`).
- **Seguridad básica**: cero referencias a `service_role` en `src/`; `.env.local` confirmado en `.gitignore` (`git check-ignore` OK); comisión 3% calculada solo en Server Components (`Math.ceil(precio_base * 0.03)`).
- **Design system fiel a CLAUDE.md**: paleta completa en `globals.css @theme inline`, fuentes Jakarta + Inter vía `next/font`, navbar 65px, radios y sombras según spec.
- **`lang="es"` y metadata raíz** con OpenGraph `es_MX` correctos.
- **Mobile-first real**: bottom nav del panel propietario, tablas con vista de cards en móvil, sheet lateral en navbar, grids responsive en todo.
- **Roles consistentes**: `"cliente" | "propietario" | "admin"` idéntico en `types/profiles.ts`, registro, layouts y BD (el perfil real en BD dice `propietario`). No existe el rol "anfitrion" en ningún lado (solo como texto de UI, correcto).
- **Server Actions bien tipadas**: form-native actions retornan `void` + `redirect()`; las llamadas por JS retornan discriminated unions; verificación de propiedad (salón pertenece al propietario, reserva pertenece al cliente) en cada action.

---

## 🔴 Problemas CRÍTICOS (bloquean el desarrollo)

### C1. Catálogos `tipos_evento` y `servicios` vacíos
- **Problema**: Ambas tablas existen pero tienen **0 filas** (verificado vía REST con anon key — son tablas de lectura pública, así que vacío real, no RLS).
- **Ubicación**: BD Supabase, tablas `tipos_evento` y `servicios`.
- **Causa raíz**: Nunca se ejecutó el seed de catálogos.
- **Impacto**: `SalonForm` renderiza las secciones "Tipos de evento" y "Servicios" sin opciones; los filtros por tipo en `/salones` no muestran nada; la homepage de tipos de evento queda vacía. Bloquea crear salones completos.
- **Solución propuesta**: Seed SQL con los catálogos de CLAUDE.md (Infantil, Quinceañera, Boda, etc. / DJ, mesas, alberca, WiFi, etc.). Una migración de ~30 líneas.

### C2. Navbar enlaza a ruta inexistente `/propietario/nuevo-salon` (×3)
- **Problema**: "Anuncia tu salón" apunta a una ruta que no existe; la real es `/propietario/salones/nuevo`.
- **Ubicación**: `src/components/layout/Navbar.tsx:66`, `:81`, `:185`.
- **Causa raíz**: El link se escribió en FASE 3 antes de definir la estructura real de rutas en FASE 7, y nunca se actualizó.
- **Impacto**: El CTA principal para captar anfitriones da 404. Es el link muerto que el usuario reportó.
- **Solución propuesta**: Cambiar los 3 hrefs a `/propietario/salones/nuevo`. (El proxy ya redirige a login si no hay sesión, y el layout valida el rol.)

### C3. No existe subida de fotos de salones
- **Problema**: `SalonForm` no tiene campo de fotos; no hay API route de upload; `next-cloudinary` está instalado pero sin usar. La tabla `fotos_salon` no tiene ningún camino de escritura desde la UI.
- **Ubicación**: `src/components/propietario/SalonForm.tsx` (falta sección), no existe `src/app/api/upload/`.
- **Causa raíz**: FASE 7 (CRUD de salones) se construyó sin la integración Cloudinary.
- **Impacto**: Todo salón publicado aparece sin galería en `/salones`, en el detalle y en las cards. Para un marketplace visual esto bloquea el lanzamiento.
- **Solución propuesta**: Usar `CldUploadWidget` de next-cloudinary con el preset unsigned `goparty_unsigned` (ya configurado en `.env.local`) + server action que inserte en `fotos_salon` con `orden`.

### C4. El flujo de CREAR una reserva no existe
- **Problema**: Hay UI completa para *ver y gestionar* reservas, pero ningún formulario/action para *crearlas*. La `ReservaCard` del detalle de salón muestra precios pero no tiene flujo de reserva funcional.
- **Ubicación**: `src/app/(main)/salones/[id]/page.tsx` (ReservaCard), no existe `components/reservas/`.
- **Causa raíz**: Fase aún no construida (es el siguiente gran bloque según el plan).
- **Impacto**: El core del negocio no opera; nada genera filas en `reservas`, `pagos`, `conversaciones`.
- **Solución propuesta**: FASE de reservas: `CalendarioDisponibilidad` (con `bloqueos` + fechas ocupadas), server action `crearReserva` con código `GO-YYYY-NNNN`, cálculo de anticipo 20-30% y comisión 3% en servidor, luego checkout Stripe TEST.

### C5. ⚠️ NO VERIFICADO: trigger de creación de perfiles
- **Problema**: No se pudo confirmar si el trigger `on_auth_user_created` existe y está habilitado (sin MCP en esta sesión). La evidencia indirecta: el único perfil existente se creó a las 02:57 del 11-jun, posiblemente por el *fallback* del layout y no por el trigger.
- **Ubicación**: BD — `auth.users` → `public.profiles`.
- **Causa raíz**: El SQL del trigger se entregó al usuario para ejecutar manualmente; no hay confirmación de que se corrió.
- **Impacto**: Si no existe, cada cliente nuevo navega sin perfil (Navbar sin nombre, reservas sin nombre de cliente). El fallback solo cubre a propietarios que visiten su panel.
- **Solución propuesta**: Primera tarea con MCP activo: `select * from pg_trigger` / revisar función `handle_new_user`. Si falta, ejecutar el SQL ya redactado (incluido el backfill de usuarios existentes).

---

## 🟡 Problemas IMPORTANTES (no bloquean pero deben arreglarse pronto)

### I1. `profiles` legible por anónimos, expone `telefono`
- **Problema**: Con la anon key **sin sesión** se puede leer `profiles` completo, incluyendo `telefono`, `apellido`, `verificado`.
- **Ubicación**: Política RLS de `profiles` en Supabase.
- **Causa raíz**: Política SELECT demasiado permisiva (probablemente `USING (true)`).
- **Impacto**: Fuga de datos personales (teléfonos de usuarios) a cualquiera con la anon key — que es pública por diseño. Además contradice la regla de negocio de ocultar teléfonos (anti-evasión de comisión).
- **Solución propuesta**: Política SELECT pública solo para columnas seguras vía vista, o restringir: el propio usuario ve todo, otros autenticados solo `nombre, avatar_url`. Mínimo: quitar acceso anon.

### I2. `/mensajes` y `/favoritos` son placeholders
- **Problema**: Ambas páginas son `<h1>texto</h1>` sin lógica.
- **Ubicación**: `src/app/(main)/mensajes/page.tsx`, `src/app/(main)/favoritos/page.tsx`.
- **Impacto**: Links visibles en UserMenu/navbar móvil llevan a páginas vacías. El botón "Mensajes con el anfitrión" de mis-reservas/[id] apunta a una página sin chat.
- **Solución propuesta**: Construir favoritos (sencillo: tabla + toggle en SalonCard) y la fase de mensajería Realtime (mayor).

### I3. Cero `error.tsx` y cero `loading.tsx` en todo el árbol de rutas
- **Problema**: Ninguna ruta tiene error boundary ni loading UI. Un error de Supabase en producción muestra la pantalla genérica de Next; las navegaciones a páginas con queries pesadas no muestran skeleton.
- **Ubicación**: `src/app/**` (ausencia).
- **Impacto**: UX pobre ante fallos y cargas; existe `SalonCardSkeleton` pero solo se usa en la homepage vía Suspense.
- **Solución propuesta**: `error.tsx` global + por grupo `(main)`, `loading.tsx` con skeletons en `/salones`, `/propietario/*`, `/mis-reservas`.

### I4. `.env.local` con errores de formato
- **Problema**: Línea 14: `STRIPE_WEBHOOK_SECRET= whsec_...` tiene **espacio inicial en el valor** (el secret leído incluirá el espacio o fallará la verificación de firma del webhook). Línea 31: hay un `+` suelto al final del archivo.
- **Ubicación**: `goparty/.env.local:14` y `:31`.
- **Impacto**: Cuando se implemente el webhook de Stripe, la verificación de firma fallará de forma difícil de depurar.
- **Solución propuesta**: Quitar el espacio y el `+`. (1 minuto, pero hay que recordarlo.)

### I5. Login y registro validan a mano, sin Zod
- **Problema**: CLAUDE.md regla 3 exige Zod antes de enviar a Supabase. `registro/page.tsx` valida con `if`s manuales; `login` no valida formato.
- **Ubicación**: `src/app/(auth)/registro/page.tsx:28-39`, `login/page.tsx`.
- **Impacto**: Inconsistencia con el estándar del proyecto; validaciones duplicadas a futuro.
- **Solución propuesta**: `src/lib/validations/auth.ts` con `RegistroSchema`/`LoginSchema` + react-hook-form (mismo patrón que `SalonSchema`).

### I6. `database.types.ts` sigue siendo placeholder manual
- **Problema**: Solo `salones`, `salon_tipos_evento` y `salon_servicios` tienen tipos Insert/Update explícitos; el resto usa index signature genérica. Todos los SELECT llevan `as unknown as T` — sin verificación real contra el esquema.
- **Ubicación**: `src/types/database.types.ts`.
- **Impacto**: Errores de columnas/tipos solo se descubren en runtime. Por ejemplo, no se pudo verificar tipográficamente que `reservas.precio_total` exista con ese nombre.
- **Solución propuesta**: `npx supabase gen types typescript --project-id uyejlrvdwxjotasnwwot > src/types/database.types.ts` y eliminar los casts dobles gradualmente. (FASE 10 pendiente.)

### I7. Sin metadata en páginas de auth y sin sitemap/robots
- **Problema**: `login`, `registro`, `recuperar-contrasena`, `reset-password` son client components sin `metadata` (todas se titulan con el título raíz). No existe `app/sitemap.ts` ni `app/robots.ts`.
- **Impacto**: SEO subóptimo; indexación sin control en pre-lanzamiento (puede ser deseable bloquear todo con robots hasta lanzar).
- **Solución propuesta**: Envolver las páginas auth en un server component con `metadata`, agregar `robots.ts` (Disallow temporal) y `sitemap.ts`.

### I8. ⚠️ NO VERIFICADO: RLS, Realtime, índices, funciones
- **Problema**: Imposible auditar sin MCP: estado de RLS por tabla (solo sabemos que la mayoría de tablas devuelven `[]` a anon — consistente con RLS activo O tablas vacías; `profiles` demuestra que al menos una política es laxa), publicación Realtime de `mensajes`/`conversaciones`, índices sobre FKs, triggers de `conversaciones` al confirmar reserva, y si las funciones son `SECURITY DEFINER` con `search_path`.
- **Solución propuesta**: Reiniciar sesión de Claude Code → `/mcp` para autenticar → correr la batería de queries de introspección (`pg_policies`, `pg_trigger`, `pg_proc`, `pg_indexes`, `pg_publication_tables`).

---

## 🟢 Mejoras OPCIONALES (nice to have)

### O1. Código de mapas sin usar (muerto por ahora)
- `AddressAutocomplete.tsx` y `lib/maps/geocoding.ts` no se importan desde ningún lado. Están bien escritos (geocoding es server-only con su propia key y cache). Integrarlos a `SalonForm` (autocomplete de dirección + lat/lng) cuando se haga el fix C3, o dejarlos para esa fase.

### O2. Misma API key de Google Maps para cliente y servidor
- `.env.local` usa la misma key en `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` y `GOOGLE_MAPS_SERVER_KEY` sin restricciones. Antes de producción: key de browser restringida por referrer + key de server restringida por IP.

### O3. Botón "Dejar una reseña" no lleva a un formulario
- En `mis-reservas/[id]` el CTA de reseña enlaza al detalle del salón, donde no hay formulario de reseña. Cuando se construya el sistema de reseñas, enlazar a un flujo real (modal o `/resenas/nueva?reserva=...`).

### O4. Sidebar de propietario enlaza a `/propietario/resenas`
- La KPI de calificación en el dashboard enlaza a `/propietario/resenas`, ruta aún no creada (404). Crear la página o quitar el href hasta que exista.

### O5. Paginación de mis-reservas separa "próximas/anteriores" solo dentro de la página actual
- La separación próximas/pasadas se hace sobre los 12 resultados de la página, no globalmente. Con >12 reservas la agrupación puede partir raro. Aceptable por ahora; ordenar por relevancia cuando haya datos reales.

---

## 📊 Inconsistencias entre BD y Código

| # | Tema | BD (real) | Código | Riesgo |
|---|---|---|---|---|
| 1 | Columnas de `profiles` | `id, nombre, apellido, telefono, rol, avatar_url, verificado, created_at, updated_at` | El código solo usa `nombre, rol` (y el fallback upsert escribe solo `id, nombre, rol`) | Bajo — compatible; `apellido/telefono` quedan null |
| 2 | Metadata de registro | El trigger (si existe) esperaría `raw_user_meta_data->>'nombre'` y `->>'rol'` | `signUp` envía `{ nombre, rol }` ✅ | Coincide — pero el trigger está ⚠️ NO VERIFICADO |
| 3 | Catálogos | `tipos_evento`, `servicios` vacíos | Código asume que tienen filas (forms, filtros, homepage) | **Crítico** (C1) |
| 4 | Tipos TS vs esquema | Esquema real desconocido para TS | `database.types.ts` placeholder + casts `as unknown as` | Medio (I6) |
| 5 | Estados de reserva | Sin verificar CHECK/enum en BD | Código usa `pendiente_pago/confirmada/completada/cancelada/reembolsada` consistentemente | Verificar con MCP que el enum/check coincida |
| 6 | CLAUDE.md dice `middleware.ts` y `tailwind.config.ts` | — | El proyecto usa `proxy.ts` (Next 16) y Tailwind v4 sin config file — **handoff.md ya documenta esto**; CLAUDE.md está desactualizado en estos puntos | Documental |

---

## 🏗️ Funcionalidades Faltantes

- ✅ Homepage completa (7 secciones, queries reales, skeletons)
- ✅ Página de exploración `/salones` (filtros, sort, paginación, URL params)
- ✅ Detalle de salón `/salones/[id]` (galería, mapa, reseñas UI, card de precios con comisión 3%)
- ✅ Autenticación completa (email, Google OAuth, recuperación de contraseña, protección por rol)
- ✅ Dashboard del propietario (KPIs, próximas reservas, resumen salones)
- ✅ CRUD de salones del propietario (crear, editar, pausar, eliminar) — **sin fotos (C3)**
- ✅ Gestión de reservas del propietario (tabla, filtros, detalle, cambios de estado)
- ✅ Mis reservas del cliente (listado, detalle, cancelar pendientes)
- 🚧 Sistema de reservas — solo lectura/gestión; **falta crearlas** (calendario disponibilidad + action + código GO-YYYY-NNNN) (C4)
- 🚧 Google Maps — mapa en detalle ✅; autocomplete/geocoding escritos pero sin conectar (O1)
- ❌ Pagos con Stripe (checkout, webhooks, registro en `pagos`) — deps instaladas, 0 código
- ❌ Subida de imágenes con Cloudinary (C3) — dep instalada, 0 código
- ❌ Sistema de mensajería Supabase Realtime (`/mensajes` es placeholder) + moderación regex anti teléfono/correo
- ❌ Página de favoritos (placeholder) + botón corazón en SalonCard
- ❌ Sistema de reseñas (la UI de *mostrar* existe en detalle de salón; falta crear/validar reseña verificada)
- ❌ Notificaciones in-app + correos Resend (key configurada, 0 código)
- ❌ Panel de administrador (`/admin` protegido en proxy pero la ruta no existe)
- ❌ Páginas legales `/terminos` y `/privacidad` (linkadas desde registro → 404)
- ❌ error.tsx / loading.tsx / sitemap / robots (I3, I7)

---

## 📋 Plan de Implementación Sugerido

| # | Tarea | Por qué este orden | Estimado |
|---|---|---|---|
| 1 | **Activar MCP** (reiniciar sesión + `/mcp`) y completar auditoría BD: trigger de profiles, RLS de `profiles` (I1), políticas todas las tablas, Realtime | Desbloquea verificación de C5/I8 y los fixes 2-3 se hacen con SQL directo | 0.5 h |
| 2 | **Seed de catálogos** `tipos_evento` + `servicios` (C1) | Sin esto nada del flujo de salones funciona; es trivial con MCP activo | 0.5 h |
| 3 | **Fix trigger de perfiles** + backfill + cerrar RLS de `profiles` (C5, I1) | Auth es la base de todo; fuga de PII se cierra ya | 0.5 h |
| 4 | **Arreglar links del Navbar** (C2) + `.env.local` (I4) + href de resenas (O4) | 10 minutos, elimina los 404 visibles | 0.25 h |
| 5 | **Subida de fotos Cloudinary** en SalonForm (C3) | Prerrequisito de un marketplace usable; preset unsigned ya existe | 3 h |
| 6 | **FASE 10: tipos reales** `supabase gen types` (I6) | Antes de construir reservas, para no acumular más casts | 1 h |
| 7 | **Flujo de creación de reservas** (C4): calendario disponibilidad, action `crearReserva`, anticipo+comisión server-side | El core del negocio; depende de 2, 3 y 6 | 6 h |
| 8 | **Stripe checkout TEST + webhook** (`/api/checkout`, `/api/webhooks/stripe`) | Completa el ciclo reserva→pago→confirmada; ojo con I4 | 5 h |
| 9 | **error.tsx + loading.tsx + robots (Disallow pre-lanzamiento)** (I3, I7) | Pulido necesario antes de pruebas con usuarios reales | 2 h |
| 10 | **Favoritos** (I2 parcial) | Rápido y de alto valor percibido | 2 h |
| 11 | **Mensajería Realtime + moderación regex** | Depende del trigger de conversaciones al confirmar reserva (verificar en paso 1) | 8 h |
| 12 | **Reseñas verificadas, páginas legales, Zod en auth** (I5, O3) | Cierre del MVP | 4 h |

**Tiempo estimado total: ~33 horas** de desarrollo efectivo para MVP completo sin panel admin.
(Panel admin + notificaciones Resend: +10-12 h adicionales, post-MVP.)

---

## 🎯 Recomendaciones Estratégicas

1. **No escribas más features hasta cerrar los pasos 1-4 del plan** (≈2 horas en total). Son baratos y eliminan todos los "no funciona" que has estado encontrando: catálogos vacíos, links muertos, perfiles sin crear.
2. **El MCP read-only es tu mejor inversión inmediata**: la mitad de los problemas de estas dos semanas (trigger, RLS, OAuth) fueron de configuración de Supabase invisible desde el código. Con MCP activo, esos diagnósticos toman segundos.
3. **Genera los tipos reales antes de la fase de reservas**: cada fase construida sobre el placeholder agrega casts `as unknown as` que luego habrá que limpiar. La fase de reservas será la más delicada (dinero, estados, fechas) — hazla con tipos de verdad.
4. **Cierra la fuga de `profiles` aunque estés en pre-lanzamiento**: la anon key viaja en cada página; cualquiera puede enumerar teléfonos hoy. Además, exponer teléfonos contradice tu propio modelo anti-evasión de comisión.
5. **Considera bloquear indexación con `robots.ts` hasta el lanzamiento** y abrirla con sitemap el día que publiques — evita que Google indexe el sitio a medio construir en goparty.mx.
6. **Stripe webhook**: cuando llegues al paso 8, recuerda que el secret en `.env.local` tiene un espacio inicial (I4) — si no lo corriges primero, perderás tiempo depurando firmas inválidas.
7. **Actualiza CLAUDE.md** con las realidades del stack (proxy.ts, Tailwind v4 sin config, shadcn v4 sin asChild) o referencia a handoff.md, para que cualquier sesión futura no parta de información vieja.
