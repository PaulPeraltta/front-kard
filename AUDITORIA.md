# Auditoría de frontend — Kard

Documento vivo. Registra el estado de calidad del frontend y qué falta mejorar.
Lo leen todos los agentes del proyecto (Claude, Codex, agy): **antes de tocar UI, revisá si el cambio toca algún punto de esta lista** y, si lo resolvés, marcalo como hecho acá.

Herramienta: skill `impeccable` (`.agents/skills/impeccable`). Re-auditar con `$impeccable audit`.

---

## Historial de puntajes

| Fecha | Tipo | A11y | Perf | Theming | Responsive | Integridad | Total |
|---|---|---|---|---|---|---|---|
| 2026-11-30 | Código (sin render) | 1 | 2 | 1 | 2 | 2 | **8/20 — Pobre** |
| 2026-11-30 | Código + navegador (app.kard.fi, logueado, 390px y desktop) | 1 | 2 | 1 | 3 | 2 | **9/20 — Pobre** |

Bandas: 18-20 Excelente · 14-17 Bueno · 10-13 Aceptable · 6-9 Pobre · 0-5 Crítico

---

## Pendientes

Severidad: **P0** bloquea · **P1** grave / incumple WCAG AA · **P2** menor · **P3** pulido.

### P1

- [x] **Estados contradictorios en la UI** *(verificado en navegador)*
  - Detalle de tarjeta (`app/card/[id]/page.tsx`): muestra "Pagado en su totalidad" y a la vez "Si no pagás hoy **+$56.04**" en rojo. Si está pagado, el costo de no pagar no aplica.
  - Perfil (`app/profile/page.tsx`): badge "Gmail **CONECTADO**" junto a un botón bloqueado "Conectar Gmail PRO" en plan gratuito. El usuario no sabe si está conectado o no.
  → `$impeccable harden` / `$impeccable clarify`
- [x] **Zoom deshabilitado** — `app/layout.tsx` (`maximumScale: 1`, `userScalable: false`). Usuarios con baja visión no pueden ampliar. WCAG 1.4.4. → `$impeccable adapt`
- [ ] **Contraste insuficiente** *(medido en navegador)* — `text-slate-400` sobre `slate-50` da **2.51:1** (mínimo 4.5:1). Afecta todos los rótulos de sección ("Estado general", "Todas las tarjetas", "Total a pagar", "Vencimiento", "Pago mínimo"…), "Buenas noches", "Volver" y el copyright del footer (2.47:1). Sobre navy, `white/35–40` da ~3:1 ("Próximos cierres", "• xxxx", "Pagando a tiempo…"). "+$56.04" en rojo: 3.64:1. WCAG 1.4.3. → `$impeccable colorize`
- [x] **Modales inaccesibles** *(verificado con teclado en "Agregar resumen")* — al abrir, el foco queda en el botón de atrás; Escape no cierra; no hay `role="dialog"`; el body sigue scrolleando; el botón ✕ no tiene nombre accesible. Mismo patrón en `ProUpgradeModal`, menú de `AppHeader`, modales de `app/page.tsx` y `app/card/[id]/page.tsx`. (El anillo de foco por defecto sí se ve.) WCAG 2.1.2 / 2.4.3 / 4.1.2. → `$impeccable harden`
- [ ] **Botones de sólo ícono sin nombre** *(verificado)* — eliminar tarjeta (tacho rojo, `/cards` y detalle), sincronizar (flotante), cerrar modal, menú de perfil (avatar con `alt=""`). Un lector de pantalla anuncia "botón" sin más. WCAG 4.1.2. → `$impeccable harden`
- [ ] **Texto de 8–9px** — 74 usos en código. Renderizado: el perfil tiene 16 textos de 9px; el detalle de tarjeta 11 (todos los rótulos de datos: "Total a pagar", "Vencimiento"…). Piso recomendado: 12px. → `$impeccable typeset`
- [ ] **Targets táctiles bajo 24px** *(medido a 390px)* — "Editar" en perfil (38×16), "Volver" (66×20 en perfil, 55×16 en detalle). WCAG 2.5.8. Además bajo 44px: campana y menú (36×36), filtros de `/cards` (34px alto), "Ir al homebanking" (32px alto). → `$impeccable adapt`
- [x] **Inputs sin label** — 14 `<input>`, 0 `htmlFor`; varios dependen sólo del placeholder (DNI, User ID, contraseña PDF). WCAG 1.3.1 / 3.3.2. → `$impeccable harden`

### P2

- [ ] **Sin design tokens** — 330 hex hardcodeados (`#090957` ×206, `#5ce1e6` ×49, `#0c0c7a` ×26). Definir `@theme` en `app/globals.css` y reemplazar. → `$impeccable extract`
- [x] **Fuente Geist cargada pero no aplicada** *(confirmado en producción)* — `app/layout.tsx` crea `--font-geist-sans/mono` pero nunca agrega `.variable` al `<body>`. Producción descarga 2 archivos woff y renderiza con `ui-sans-serif, system-ui`. Aplicarla o quitarla. → `$impeccable typeset`
- [x] **Imágenes sin optimizar** *(confirmado)* — 13 `<img>` sin `next/image`; `logo_transparent.png` pesa **229KB** en cada página y se muestra a ~40–80px. → `$impeccable optimize`
- [ ] **LCP lento en detalle de tarjeta** — ~3.5s medido; 640KB de JS cliente. Las páginas son 100% client components que cargan datos después del render. → `$impeccable optimize`
- [ ] **Sin `prefers-reduced-motion`** — y `transition-all` en 83 lugares (animar propiedades concretas). → `$impeccable animate`
- [x] **i18n incompleto** *(lang dinámico + pt completo; quedan strings hardcodeados → C2b)* — `<html lang="es">` fijo aunque la app cambia a en/pt; `locales/pt.json` tiene ~20 líneas menos que es/en; ~13 strings en español hardcodeados (ej. "Guardar DNI"). → `$impeccable harden`
- [x] **`user-select: none` global** — `app/globals.css` impide copiar montos, fechas, números de resumen. Limitarlo a controles. → `$impeccable polish`

### P3

- [ ] **`outline-none` (14 usos)** — verificar que cada uno tenga reemplazo `focus-visible`. → `$impeccable polish`
- [ ] **Páginas cliente muy grandes** — `app/card/[id]/page.tsx` (1076 líneas), `app/page.tsx` (811), `app/profile/page.tsx` (732). Dividir en componentes. → `$impeccable distill`

---

## Lo que funciona bien (mantener)

- Sensación nativa en iOS: safe-area insets, sin rebote, sin tap highlight, manifest PWA completo.
- Identidad consistente: navy `#090957` + cian `#5ce1e6` aplicada con coherencia.
- La mayoría de la UI pasa por `LanguageContext` (es/en/pt).
- `alt` presente en las imágenes.

---

## Orden de trabajo sugerido

1. `$impeccable harden` — estados contradictorios, modales, nombres en botones de ícono, labels, `lang`, completar pt
2. `$impeccable adapt` — zoom + targets táctiles
3. `$impeccable typeset` — escala tipográfica, aplicar Geist
4. `$impeccable colorize` — contraste
5. `$impeccable extract` — tokens en `globals.css`
6. `$impeccable optimize` — imágenes
7. `$impeccable animate` — reduced-motion
8. `$impeccable polish` — pasada final

---

## Verificación en navegador (2026-11-30)

Revisado en `app.kard.fi` logueado: `/`, `/cards`, `/dashboard`, `/notifications`, `/profile`, `/card/[id]` y el modal "Agregar resumen", a 390px y en desktop.

- **Sin scroll horizontal** en ninguna página a 390px (los blobs decorativos están recortados).
- Contraste, targets, modales y fuente: confirmados; detalle en los pendientes de arriba.
- No probado: lector de pantalla real, flujos que envían datos (subir PDF, borrar, pagar), `/notifications` con contenido.
