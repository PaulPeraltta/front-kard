# Hoja de ruta — mejoras de frontend

Basada en `AUDITORIA.md` (2026-11-30, 9/20). Objetivo: **≥15/20** (banda "Bueno").

**Roles**
- **Claude** — coordina: despacha tareas, revisa diffs, corre `npm run lint` + `npm run build`, verifica en navegador y marca `AUDITORIA.md`. No escribe features.
- **Codex** (GPT-6-Luna) — tareas con **lógica, estado y comportamiento**: bugs de datos, foco/teclado en modales, refactors, rendimiento. Razona mejor sobre TypeScript y flujos.
- **agy** (Gemini 3.8 Flash) — tareas **amplias y mecánicas/visuales**: CSS, tokens, tipografía, assets, traducciones. Rápido para barridos de muchos archivos con reglas claras.

**Reglas para los agentes**
1. Leer `AGENTS.md` y `node_modules/next/dist/docs/` antes de tocar código (Next 16 tiene cambios).
2. Usar la skill `impeccable` con el comando indicado en cada tarea.
3. **Sólo editar los archivos de tu tarea.** Dentro de una fase, Codex y agy nunca comparten archivos.
4. No hacer commit; Claude revisa y commitea al cerrar cada tarea.
5. Al terminar: `npm run lint` sin errores nuevos y un resumen de qué cambió.

---

## Fase 1 — Bugs y base (en paralelo)

### C1 · Estados contradictorios — **Codex** · P1 · `$impeccable harden`
Archivos: `app/card/[id]/page.tsx`, `app/profile/page.tsx`
- Detalle de tarjeta: si el resumen está pagado en su totalidad, no mostrar "Si no pagás hoy +$X" (o mostrar el ahorro logrado).
- Perfil: un único estado para Gmail. Si está conectado, no mostrar "Conectar Gmail PRO"; si es plan gratuito y no puede usarlo, no decir "Conectado".
- Hecho cuando: ningún estado del perfil ni del detalle se contradice; revisar el origen de los datos, no sólo esconder el texto.

### C2 · Modales y controles accesibles — **Codex** · P1 · `$impeccable harden`
Archivos: `components/UploadModal.tsx`, `components/ProUpgradeModal.tsx`, `components/AppHeader.tsx`, `components/UploadButton.tsx`, `components/SearchBar.tsx`, `app/page.tsx`, `app/cards/page.tsx`, `context/ConfirmContext.tsx`, nuevo `hooks/useDialog.ts` (o componente `Dialog`)
- Un solo patrón de diálogo reutilizable: `role="dialog"`, `aria-modal`, `aria-labelledby`, foco al abrir, trampa de foco, Escape cierra, foco vuelve al disparador, bloquea scroll del body.
- `aria-label` en botones de sólo ícono: cerrar, eliminar tarjeta, sincronizar, menú de perfil, notificaciones.
- `<label>` (visible o `sr-only`) en todos los inputs: búsqueda, DNI, contraseña del PDF.
- Hecho cuando: el modal "Agregar resumen" se usa entero con teclado y cierra con Escape.
- *Depende de C1 sólo en `app/card/[id]` y `app/profile`: hacer C1 primero.*

### A1 · Base global — **agy** · P1/P2 · `$impeccable adapt` + `$impeccable typeset`
Archivos: `app/layout.tsx`, `app/globals.css`, `context/LanguageContext.tsx`, `locales/*.json`
- Habilitar zoom: quitar `maximumScale` y `userScalable` del viewport.
- Aplicar Geist: agregar las clases `.variable` al `<html>`/`<body>` y mapearlas en `@theme` (o quitar la fuente si no se usa).
- `user-select: none` sólo en controles (botones, nav), no en todo el documento.
- Bloque `@media (prefers-reduced-motion: reduce)` intencional (reducir desplazamientos, mantener cambios de estado).
- Definir tokens en `@theme`: `--color-navy` (#090957), `--color-navy-2` (#0c0c7a), `--color-cyan` (#5ce1e6), texto secundario **accesible** (≥4.5:1 sobre `slate-50` y blanco). **Sólo definirlos**, el reemplazo es A3.
- `lang` dinámico: actualizar `document.documentElement.lang` al cambiar de idioma.
- Completar `locales/pt.json` con las claves que faltan respecto de `es.json`.
- Hecho cuando: se puede hacer zoom en móvil, la app renderiza en Geist y pt tiene las mismas claves que es.

### A2 · Imágenes — **agy** · P2 · `$impeccable optimize`
Archivos: `public/*.png`, `public/icons/*`, `app/login/page.tsx`, `components/BankLogo.tsx`, `components/AuthButton.tsx`
- Re-exportar `logo_transparent.png` (229KB) y `logo.png` a tamaño real ×2, WebP/PNG optimizado (<20KB objetivo).
- Usar `next/image` donde la fuente sea local; mantener `<img>` en logos externos/dinámicos con `loading="lazy"` y tamaños.
- Hecho cuando: ninguna imagen de la app pesa >30KB salvo íconos PWA.

---

## Fase 2 — Barrido visual (agy solo; Codex revisa)

Se hace con la Fase 1 ya mergeada, porque toca casi todos los archivos de UI.

### A3 · Tokens + contraste + escala tipográfica — **agy** · P1/P2 · `$impeccable extract` → `$impeccable colorize` → `$impeccable typeset`
Archivos: todos los `.tsx` en `app/` y `components/`
- Reemplazar hex hardcodeados por los tokens de A1 (`bg-[#090957]` → `bg-navy`, etc.).
- Texto secundario: `text-slate-400` → token accesible; sobre navy, mínimo `white/70`.
- Escala tipográfica: piso 12px. `text-[8px]`/`text-[9px]` → 12px; `text-[10px]`/`text-[11px]` → 12px salvo badges en mayúsculas con tracking (mínimo 11px).
- Hecho cuando: 0 hex de marca sueltos en JSX y 0 textos <11px.

### C3 · Revisión de A3 — **Codex** · sólo lectura
- Revisar el diff de A3 buscando regresiones (clases mal reemplazadas, layouts rotos por texto más grande). Reportar, no editar.

---

## Fase 3 — Interacción y rendimiento (secuencial)

### C4 · Targets táctiles — **Codex** · P1 · `$impeccable adapt`
- "Editar", "Volver" ≥24px de alto (ideal 44px de área táctil con padding o pseudo-elemento); campana, menú y filtros a 44px.

### C5 · Rendimiento y estructura — **Codex** · P2/P3 · `$impeccable optimize` + `$impeccable distill`
Archivos: `app/card/[id]/page.tsx`, `app/page.tsx`, `app/profile/page.tsx`
- Dividir las páginas gigantes (1076/811/732 líneas) en componentes.
- Bajar el LCP del detalle (~3.5s): mostrar un skeleton con el layout final; evaluar fetch en servidor.
- Hecho cuando: ninguna página tiene más de 400 líneas y el LCP del detalle baja de 2.5s.

### A4 · Movimiento — **agy** · P2 · `$impeccable animate`
- `transition-all` → propiedades concretas (`transition-colors`, `transition-transform`…).
- Verificar el comportamiento con `prefers-reduced-motion`.
- *Después de C5 (mismos archivos).*

---

## Fase 4 — Cierre (Claude)

- `$impeccable polish` sobre todo.
- Re-auditar (`$impeccable audit` + navegador en `app.kard.fi`) y agregar la fila al historial de `AUDITORIA.md`.

---

## Estado

| Tarea | Agente | Fase | Estado |
|---|---|---|---|
| C1 Estados contradictorios | Codex | 1 | ✅ |
| C2 Modales y controles | Codex | 1 | ✅ |
| A1 Base global | agy | 1 | ✅ |
| A2 Imágenes | agy | 1 | ✅ |
| A3 Tokens/contraste/tipo | agy | 2 | ⬜ |
| C3 Revisión A3 | Codex | 2 | ⬜ |
| C4 Targets táctiles | Codex | 3 | ⬜ |
| C5 Rendimiento/estructura | Codex | 3 | ⬜ |
| A4 Movimiento | agy | 3 | ⬜ |
| Polish + re-auditoría | Claude | 4 | ⬜ |
