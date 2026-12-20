# MEMORY.md — Diario de Estudio
Memoria del proyecto entre sesiones. Máximo ~50 líneas: resume o elimina lo que ya no
aporte.

## Estado actual
- v1.5 funcionando: sesiones (fecha, tema, minutos), racha, tira de 7 días, mejor racha,
  semana, mes, lista con borrado y `diarioDeEstudio.sesiones`.
- Mapa de calor: fases 1–4 completas (lógica, HTML, estilos y `app.js`). Falta la
  verificación final (fase 5, T18–T23). El campo de fecha tiene `max` = hoy y valida
  fechas futuras en JS.

## Decisiones (y por qué)
- Sin backend ni dependencias: debe abrirse con doble clic (`file://`).
- Fecha editable para registrar días pasados y ver crecer la racha.
- Mejor racha al vuelo (no se guarda): máximo de días consecutivos hasta hoy, incluye la
  racha actual y excluye futuras.
- Eliminar pide `confirm`, usa `creadaEn` y borra solo la primera coincidencia; repinta
  lista, rachas, tira y resúmenes. Fecha y horas siempre locales, nunca UTC.
- Semana lunes–domingo local y mes natural local, hasta hoy, al vuelo; el mes usa `Intl`
  y `new Date(año, mes, 0)`; formatos `<60` en minutos y desde 60 en `X h Y min`.
- Diseño cuaderno: papel cuadriculado, tarjeta verde tinta, acento mostaza, casillas con
  ✓, serif del sistema para títulos/números; sin fuentes ni imágenes externas.
- Mapa: `logic.js` puro compartido entre navegador (`globalThis.StudyLogic`) y Node
  (`module.exports`) para probar sin DOM; objetivo en `diarioDeEstudio.objetivo` (texto
  entero) para no tocar el formato de sesiones; scroll solo dentro del mapa, días
  sticky, tooltip fuera del scroll; en `forced-colors` niveles por estilo/grosor de borde.
- Mapa en `app.js`: `renderHeatMap({ refreshToday })` reconstruye 364 celdas y conserva
  `scrollLeft`, foco y tooltip por fecha; registrar/eliminar usa `true`, guardar
  objetivo `false` (conserva el `hoy` del periodo). Objetivo ausente → 60 sin aviso;
  inválido/ilegible → 60 con aviso sin sobrescribir; si falla `setItem` se aplica en
  memoria y se avisa. Roving `tabindex` en una celda (hoy al abrir), flechas con topes,
  `Inicio`/`Fin`; toque con umbral de arrastre de 8 px; cierre por misma celda, fuera o
  `Escape`.

## Aprendizajes y errores a evitar
- `AGENTS.md` tenía una clave y formato de datos erróneos; corregido a
  `diarioDeEstudio.sesiones`, sin migrar datos.
- Los formularios son `novalidate`: validar en JS y mantener `max` al día al iniciar,
  resetear y enviar.
- Verificar móvil 320–420 px con CDP (`Emulation.setDeviceMetricsOverride`), no con
  capturas headless `--window-size`, que recortan el ancho en Windows.
- Comprobar que títulos, números y tira de 7 días caben tras cambiar la tarjeta de racha.

## Próximos pasos
- Fase 4 completada (T13–T17) y verificada con Chrome DevTools y `localStorage` aislado
  (364 celdas, niveles, objetivo inválido/fallos, teclado, táctil, 320–1024 px, zoom
  200 %, consola limpia); `node --test` 19/19 en verde. Siguiente: Fase 5 (T18–T23).
