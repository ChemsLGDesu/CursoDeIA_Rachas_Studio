# Tareas — Historial completo de sesiones

Orden estricto de dependencia. **Puerta obligatoria:** no empezar la fase de interfaz
hasta que T1–T4 estén completas y `node --test` esté en verde. Cada tarea debe durar como
máximo 20–30 minutos. No se crean archivos nuevos: se modifican `logic.js`,
`tests/study-logic.test.js`, `index.html`, `styles.css`, `app.js` y `MEMORY.md`.

## Fase 1 — Lógica pura y pruebas (puerta)

- [x] **T1. Añadir constantes, textos y utilidades de sesión a `logic.js` con sus pruebas.**
  Archivos: `logic.js`, `tests/study-logic.test.js`. — RF-1, RF-3, RF-5.
  Hecho cuando: `StudyLogic` exporta `MAIN_LIST_LIMIT = 5`, `MONTH_NAMES_ES` (Enero…Diciembre), `SESSION_TEXTS`, `isSessionRecord`, `getSessionDisplay` y `buildDeleteAriaLabel`; los tests cubren tema ausente/vacío/solo espacios/número → “Sin tema”, minutos `"45"`/`null`/`undefined`/`NaN`/`Infinity`/`0`/negativos → “Sin minutos válidos”, `45` → `"45 min"`, fechas inválidas (`2026-02-30`, con hora, con barras, un dígito, número) → `hasValidDate` falso, `2024-02-29` válido y los cuatro formatos del nombre accesible; `node --test` en verde.

- [x] **T2. Implementar el orden con desempates, el recorte a 5 y el umbral del botón.**
  Archivos: `logic.js`, `tests/study-logic.test.js`. — RF-1, RF-2, RF-4.
  Hecho cuando: `orderSessions(sessions)` devuelve las sesiones guardadas (con `storedIndex`, ignorando elementos que no son sesiones) con fechas válidas primero en orden fecha descendente y `creadaEn` descendente, y desempate final por `storedIndex` ascendente, y después las inválidas por `creadaEn` descendente con el mismo desempate; `buildSessionViews(sessions, today, limit = 5)` devuelve `total`, `canOpenHistory` (`total > limit`) y `main` (máximo 5); los tests cubren 0, 1, 5, 6 y 500 sesiones, `creadaEn` ausente/repetido/`NaN`/`Infinity`/cadena/`null`, válidas antes que inválidas, duplicados exactos y 4 sesiones + 10 ignorados → `canOpenHistory` falso; la lista original no se muta y no lanza con `null` o no-array.

- [x] **T3. Implementar la agrupación por año y mes, los encabezados y el grupo “Sesiones sin fecha válida”.**
  Archivos: `logic.js`, `tests/study-logic.test.js`. — RF-3, RF-5.
  Hecho cuando: `buildSessionViews` devuelve `history.years` con los años que tienen al menos una sesión con fecha válida del más reciente al más antiguo, cada uno con sus 12 meses de Enero a Diciembre, `count`, `isEmpty`, `headerText` (“Diciembre 2026 · 3 sesiones”, “Enero 2026 · 1 sesión”, “Enero 2026” si está vacío), `headingId` (“anio-2026”, “mes-2026-12”) y las sesiones del mes ordenadas; `history.invalid` es `null` sin sesiones inválidas y si las hay contiene el grupo “Sesiones sin fecha válida” con `headingId` “grupo-sin-fecha” y las sesiones por registro descendente; las inválidas no aparecen en ningún mes ni año; los tests cubren 2024 y 2026 sin 2025, año solo con fecha futura válida, futuras contadas en su mes, 29 de febrero, cambio de año, encabezados exactos y grupo ausente cuando se queda sin sesiones.

- [x] **T4. Completar los casos límite de datos y ejecutar la puerta `node --test`.**
  Archivos: `logic.js`, `tests/study-logic.test.js`. — RF-1, RF-2, RF-3, RF-4, RF-5, RF-6.
  Hecho cuando: los tests cubren datos corruptos (JSON no aplica en lógica; `null`, `undefined`, objeto y cadena como lista → vistas vacías), mezcla de sesiones con elementos ignorados sin alterar `total` ni `canOpenHistory`, que `today` anterior a una fecha válida futura no la filtra, 500 sesiones en 3 años agrupadas correctamente y que los 19 tests anteriores de la spec 001 siguen pasando; `node --test` termina en verde sin tests fallidos ni omitidos. **No avanzar a T5 hasta cumplir esto.**

## Fase 2 — Estructura y estilos

- [x] **T5. Actualizar la sección “Sesiones” en `index.html`.**
  Archivos: `index.html`. — RF-2, RF-3.
  Hecho cuando: la sección tiene `id="seccion-sesiones"` y `aria-labelledby="sesiones-titulo"`, el `h2` con `id="sesiones-titulo"` y `tabindex="-1"`, el botón `type="button" id="boton-historial"` con `aria-expanded="false"`, `aria-controls="historial-sesiones"`, `hidden` y texto “Ver todas las sesiones”, justo después del `h2` y antes de `#sin-sesiones` y `#lista-sesiones`; se añade `<div class="historial-sesiones" id="historial-sesiones" hidden></div>` después de la lista; se conservan los ids actuales; al abrir `index.html` con `file://` no hay errores en consola y la vista no cambia.

- [x] **T6. Estilar el botón del historial, sus encabezados y la adaptación a móvil.**
  Archivos: `styles.css`. — RF-2, RF-3, RF-7.
  Hecho cuando: `.boton-historial` sigue el tratamiento de `.boton-objetivo` con foco visible; las filas del historial reutilizan `.lista-sesiones`/`.sesion` (filas con separador, no tarjetas); los `h3` de año y `h4` de mes usan `--serif`, separadores con `--linea`, sin anchos fijos y con salto de línea; `.historial-mes-vacio` se muestra con estilo sobrio; `.historial-sesiones[hidden]` queda oculto de verdad; en 280, 320, 375, 421 px y escritorio hay una sola columna sin desbordamiento horizontal y los encabezados no se recortan; los botones de eliminar miden 34 × 34 px por encima de 420 px y 38 × 38 px en móvil; al 200 % de zoom no hay desbordamiento; en `forced-colors` los encabezados, el aviso de mes vacío y el foco son distinguibles; se respeta `prefers-reduced-motion`.

## Fase 3 — Aplicación e interacción

- [x] **T7. Pintar la vista principal y el historial desde `buildSessionViews`.**
  Archivos: `app.js`. — RF-1, RF-3, RF-5.
  Hecho cuando: `mostrarSesiones()` (mismo nombre y mismas tres llamadas) calcula las vistas con `StudyLogic.buildSessionViews(sesiones, fechaDeHoy())` y pinta solo `views.main` en `#lista-sesiones` (máximo 5 filas) o el historial en `#historial-sesiones` según `historialAbierto`; cada fila muestra `themeText`, la fecha con `formatearFecha` o “Sin fecha válida”, `minutesText`, y el botón de eliminar con `buildDeleteAriaLabel`, `data-indice = storedIndex` y `data-grupo`; el historial crea `div[role="group"]` con `aria-labelledby` por año y por grupo final, `h3`/`h4` con `tabindex="-1"`, `ul` con `aria-labelledby` por mes con sesiones, el aviso “Sin sesiones este mes” en los meses vacíos y el grupo “Sesiones sin fecha válida” sin recuento; `#sin-sesiones` se muestra solo con el diario vacío y el historial cerrado; al iniciar con 500 sesiones y el historial cerrado solo hay 5 filas en el DOM; racha, mejor racha, 7 días, semana, mes y mapa siguen igual.

- [x] **T8. Gestionar el botón “Ver todas las sesiones” / “Ocultar historial” con ARIA y `Escape`.**
  Archivos: `app.js`. — RF-2, RF-4.
  Hecho cuando: el botón se muestra solo si `canOpenHistory` y su texto y nombre accesible son “Ver todas las sesiones” u “Ocultar historial” según el estado; al activarlo con ratón, toque, `Enter` o espacio se alterna la vista, se actualiza `aria-expanded` y el foco permanece en el botón; con el historial abierto la lista de 5 y el estado vacío están ocultos, y con el historial cerrado el contenedor `#historial-sesiones` está oculto y vacío; `Escape` con el foco en el botón o dentro del historial lo cierra y devuelve el foco al botón; `Tab` recorre botón → botones de eliminar de la vista visible sin atrapar el foco; si al eliminar el total baja a 5 o menos el historial se cierra, el botón se oculta y el foco pasa al encabezado “Sesiones”; al recargar el historial aparece cerrado; comprobado en Chrome DevTools.

- [x] **T9. Registrar y eliminar actualizando ambas vistas, recuentos y foco.**
  Archivos: `app.js`. — RF-4, RF-5, RF-6.
  Hecho cuando: `eliminarSesion` recibe el `storedIndex` de la fila, valida índice y sesión, confirma con el mismo `confirm("¿Eliminar esta sesión?")`, borra exactamente una sesión con `splice`, guarda con `guardarSesiones()` sin cambiar el formato y repinta `mostrarSesiones()` y `mostrarRacha()`; registrar sigue añadiendo con `Date.now()` y llama a ambas; con el historial abierto, registrar añade la sesión a su mes y suma 1 al recuento sin cerrar el historial y sin cambiar `window.scrollY`; eliminar una sesión válida resta 1 a su mes y una sin fecha válida no toca recuentos; al cerrar el historial la vista principal muestra las 5 más recientes; el foco pasa al botón de eliminar en la misma posición (o el anterior, o al encabezado del mes / “Sesiones” / “Sesiones sin fecha válida” desaparece → “Sesiones”) según la tabla de §4.2 del plan, solo si el botón tenía el foco; con duplicados exactos se borra solo el confirmado; comprobado en Chrome DevTools.

## Fase 4 — Verificación manual y cierre

- [x] **T10. Verificar la funcionalidad completa, la regresión y actualizar `MEMORY.md`.**
  Archivos: `MEMORY.md` (y, si la verificación detecta fallos, los archivos implicados). — RF-1 a RF-7 y RNF.
  Hecho cuando: con datos aislados en `file://` y consola limpia se comprueban 0, 1, 5, 6 y muchas sesiones; registro, borrado con confirmación, racha, mejor racha, 7 días, semana, mes, mapa de calor y objetivo; botón y alternancia con ratón, teclado y toque; `Escape`; recuentos; foco tras eliminar en todos los casos; datos límite (fechas inválidas y futuras, temas vacíos o solo espacios, minutos no numéricos, `creadaEn` ausente o repetido, duplicados, `null`/cadenas mezclados, JSON corrupto) sin modificar los datos guardados; 280/320/375/421 px y escritorio; zoom 200 % y `forced-colors`; historial abierto y actualizado en menos de 200 ms con 500 sesiones; `node --test` en verde; y `MEMORY.md` resume el estado final, las decisiones importantes (lógica pura compartida, borrado por posición guardada, estado del historial solo en memoria) y los errores a evitar, sin superar ~50 líneas.
