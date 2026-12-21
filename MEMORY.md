# MEMORY.md — Diario de Estudio
Memoria del proyecto entre sesiones. Máximo ~50 líneas: resume o elimina lo que ya no
aporte.

## Estado actual
- v1.5 completa y verificada: sesiones, racha, mejor racha, tira de 7 días, semana, mes,
  lista con borrado, objetivo diario y mapa de calor de 52 semanas.
- Mapa: fases 1–5 terminadas (T1–T23); `logic.js` con 19 tests en verde, HTML, estilos,
  `app.js` y verificación manual en Chrome DevTools con datos aislados. Sin cambios de
  código pendientes tras la verificación.
- El campo de fecha tiene `max` = hoy y valida fechas futuras en JS.

## Decisiones (y por qué)
- Sin backend ni dependencias: debe abrirse con doble clic (`file://`).
- Mejor racha al vuelo (no se guarda): máximo de días consecutivos hasta hoy, incluye la
  racha actual y excluye futuras. Eliminar pide `confirm`, usa `creadaEn` y borra solo la
  primera coincidencia. Fechas siempre locales, nunca UTC.
- Semana lunes–domingo y mes natural locales, hasta hoy, al vuelo; formatos `<60` en
  minutos y desde 60 en horas/minutos.
- Diseño cuaderno: papel cuadriculado, tarjeta verde tinta, acento mostaza, serif del
  sistema para títulos/números; sin fuentes ni imágenes externas.
- Mapa: `logic.js` puro compartido entre navegador (`globalThis.StudyLogic`) y Node
  (`module.exports`); objetivo en `diarioDeEstudio.objetivo` (texto entero) para no tocar
  el formato de sesiones; scroll solo dentro del mapa, días sticky, tooltip fuera del
  scroll; en `forced-colors` niveles por estilo/grosor de borde.
- Mapa en `app.js`: `renderHeatMap({ refreshToday })` reconstruye 364 celdas y conserva
  `scrollLeft`, foco y tooltip por fecha; registrar/eliminar usa `true`, guardar objetivo
  `false`. Objetivo ausente → 60 sin aviso; inválido/ilegible → 60 con aviso sin
  sobrescribir; si falla `setItem` se aplica en memoria y se avisa. Roving `tabindex` en
  una celda (hoy al abrir), flechas con topes, `Inicio`/`Fin`; toque con umbral de 8 px;
  cierre por misma celda, fuera o `Escape`; región `aria-live` y error con `role=alert`.

## Aprendizajes y errores a evitar
- `AGENTS.md` tenía clave/formato de datos erróneos; corregido a
  `diarioDeEstudio.sesiones`, sin migrar datos.
- Formularios `novalidate`: validar en JS y mantener `max` al día al iniciar, resetear y
  enviar. El input `type=number` sanitiza texto no numérico a vacío antes de `parseGoal`.
- Verificar móvil con CDP (`Emulation.setDeviceMetricsOverride`/`emulate`), no con
  capturas headless `--window-size`, que recortan el ancho en Windows.
- Al repintar, reconsultar celdas por fecha: las referencias antiguas quedan desconectadas.
- Datos de prueba siempre en contexto aislado y limpiados al terminar; nunca tocar los
  datos reales del usuario.

## Próximos pasos
- Funcionalidad cerrada (T1–T23). Verificación final: datos vacíos/inválidos/niveles/
  muchas sesiones/bordes, objetivo y fallos de almacenamiento, teclado/ratón/táctil,
  280–1280 px, zoom 200 % y `forced-colors`; consola limpia y `node --test` 19/19.
