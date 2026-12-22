# Plan técnico — Historial completo de sesiones

Plan de implementación de `specs/002-sessions-history/spec.md`. Respeta
`docs/constitution.md`: HTML, CSS y JS puros; sin dependencias ni build; lógica pura
sin DOM ni `localStorage`, con `(sesiones, hoy)` como parámetros; datos existentes
intactos y pruebas con `node --test` como puerta antes de avanzar.

## 1. Archivos y responsabilidades

| Archivo | Acción | Responsabilidad |
|---|---|---|
| `logic.js` | Modificar | Lógica pura del historial: sesiones guardadas e ignoradas, valores seguros, orden con desempates, recorte a 5, umbral del botón, agrupación por año y mes, recuentos, encabezados y grupo “Sesiones sin fecha válida”. Sin DOM ni `localStorage`. |
| `tests/study-logic.test.js` | Modificar | Pruebas unitarias nuevas con `node:test` y `node:assert/strict` (se reutiliza el archivo; no se crea ninguno). |
| `index.html` | Modificar | Sección “Sesiones”: id para el encabezado, botón del historial, contenedor del historial oculto y estado vacío con los ids esperados por `app.js`. |
| `app.js` | Modificar | Estado de apertura del historial, botón, pintado de la vista principal y del historial, eliminación por posición guardada, foco tras eliminar, `Escape` y conservación de lo existente. |
| `styles.css` | Modificar | Estilos del botón del historial, encabezados de año y mes, aviso de mes sin sesiones, reutilización de filas de sesión, foco visible, responsive (280/320/375/421 px), zoom 200 % y `forced-colors`. |
| `MEMORY.md` | Modificar al terminar | Estado y decisiones del plan/implementación. No se toca `AGENTS.md`: no hay reglas nuevas permanentes. |

**No se crean archivos nuevos.** La spec 002 prohíbe ventanas o archivos nuevos de
interfaz, y la lógica y las pruebas se añaden a `logic.js` y
`tests/study-logic.test.js` existentes, por lo que no hay que pedir permiso para crear
archivos.

## 2. Lógica pura (`logic.js`)

Se añaden funciones al mismo envoltorio `StudyLogic` (identificadores en inglés, textos
visibles en español). Se reutilizan `isValidDateText` e `isValidMinutes` ya existentes
para que la validez de fechas y minutos sea exactamente la misma que en la spec 001.

### 2.1 Constantes, funciones y textos

| Función / constante | Responsabilidad | RF |
|---|---|---|
| `MAIN_LIST_LIMIT = 5` | Tamaño del recorte de la vista principal y umbral del botón (más de 5). | RF-1, RF-2 |
| `MONTH_NAMES_ES` | Nombres completos en español con inicial mayúscula: `Enero` … `Diciembre`. Se usan para los encabezados, sin depender de `Intl`. | RF-3 |
| `SESSION_TEXTS` | Textos fijos: `noTheme: "Sin tema"`, `noDate: "Sin fecha válida"`, `noMinutes: "Sin minutos válidos"`, `emptyMonth: "Sin sesiones este mes"`, `invalidGroupTitle: "Sesiones sin fecha válida"`, `showHistory: "Ver todas las sesiones"`, `hideHistory: "Ocultar historial"`. | RF-1, RF-2, RF-3, RF-5 |
| `isSessionRecord(value)` | `true` solo si `value` es un objeto no nulo y no es una lista. El resto son elementos ignorados. | RF-5 |
| `getSessionDisplay(session)` | Valores seguros de una sesión: `hasValidDate`, `dateText` (`"AAAA-MM-DD"` o `null`), `themeText` (texto tal cual si `typeof === "string"` y `trim() !== ""`; si no, `"Sin tema"`), `themeMissing` y `minutesText` (`"N min"` si `isValidMinutes(minutos)`, si no `"Sin minutos válidos"`). | RF-1, RF-3, RF-5 |
| `buildDeleteAriaLabel(display, formattedDate)` | Nombre accesible del botón de eliminar: `"Eliminar sesión de {tema} del {fecha}"`, `"Eliminar sesión de {tema} sin fecha válida"`, `"Eliminar sesión sin tema del {fecha}"` o `"Eliminar sesión sin tema ni fecha válida"`. | RF-1, RF-3, RF-5 |
| `orderSessions(sessions)` | Devuelve todas las sesiones guardadas como entradas ordenadas: primero las de fecha válida (fecha descendente; a igual fecha, orden de registro descendente; desempate final por posición guardada ascendente) y después las de fecha inválida (orden de registro descendente; desempate por posición guardada ascendente). No muta la lista original y nunca lanza. | RF-1, RF-3, RF-5 |
| `buildSessionViews(sessions, today, limit = MAIN_LIST_LIMIT)` | Orquestador puro: `total`, `canOpenHistory` (`total > limit`), `main` (como máximo 5 entradas), `history.years` (años con al menos una sesión con fecha válida, del más reciente al más antiguo, con sus 12 meses de enero a diciembre) y `history.invalid` (grupo final o `null`). | RF-1, RF-2, RF-3, RF-5 |

Notas de diseño de la lógica:

- **Sesión guardada = objeto no nulo y no lista.** `orderSessions` y
  `buildSessionViews` recorren el array guardado con su índice original (`storedIndex`)
  e ignoran el resto de elementos; los ignorados siguen en el array y no cuentan para
  `total` ni para `canOpenHistory` (RF-5).
- **Orden de registro:** solo se considera comparable si `typeof creadaEn === "number" &&
  Number.isFinite(creadaEn)`. Si falta, se repite o no es un número, el comparador
  devuelve `0` y decide el desempate por posición guardada (`storedIndex` ascendente:
  primero la que aparece antes en los datos guardados), explícito y estable aunque el
  motor no garantice estabilidad.
- **Fecha válida:** se usa `isValidDateText` existente (`AAAA-MM-DD` de 10 caracteres,
  dígitos 4-2-2, día real del calendario local, 29 de febrero en bisiesto).
- **Minutos válidos:** se usa `isValidMinutes` existente (número finito mayor que 0).
- **`today`:** se recibe para cumplir la regla de lógica pura con el día como dato
  (§6.1 de la spec) y las pruebas verifican que **no** filtra fechas futuras válidas: la
  spec 002 muestra y cuenta las sesiones futuras válidas en su mes (RF-3, RF-5).
- **Sin `Intl`:** los encabezados de mes y año se construyen con `MONTH_NAMES_ES`;
  el formateo de la fecha visible de cada sesión sigue en `app.js` con
  `formatearFecha` ya existente.

### 2.2 Forma del resultado

```text
buildSessionViews(sessions, today, limit) → {
  today,
  total,                    // sesiones guardadas reconocidas (sin elementos ignorados)
  canOpenHistory,           // total > limit  → muestra el botón
  main: [entrada],          // primeras min(total, limit) entradas
  history: {
    years: [{
      year: 2026,
      headerText: "Año 2026",
      headingId: "anio-2026",
      months: [{            // siempre 12, de Enero (1) a Diciembre (12)
        month: 1, key: "2026-01", name: "Enero",
        count,              // sesiones del mes (incluye futuras válidas)
        headerText,         // "Enero 2026 · 3 sesiones" | "Enero 2026 · 1 sesión" | "Enero 2026"
        isEmpty,            // count === 0
        headingId: "mes-2026-01",
        sessions: [entrada]
      }]
    }],
    invalid: null | {
      headerText: "Sesiones sin fecha válida",
      headingId: "grupo-sin-fecha",
      sessions: [entrada]
    }
  }
}
```

Cada entrada (en `main`, en `months[].sessions` y en `invalid.sessions`) contiene:

```text
{ storedIndex, session, hasValidDate, dateText, themeText, themeMissing, minutesText }
```

- `storedIndex` es la posición de la sesión en el array guardado original y es la
  identidad con la que se elimina (sección 3).
- Las sesiones con fecha inválida solo aparecen en `history.invalid`; nunca en un mes
  ni en `years`.
- `headerText` de un mes sin sesiones es solo `"Enero 2026"`, sin recuento; el aviso
  `"Sin sesiones este mes"` lo aporta la interfaz con `SESSION_TEXTS.emptyMonth`.

### 2.3 Algoritmo (pseudocódigo)

```text
function orderSessions(sessions):
  if not Array(sessions): return []
  entries = []
  for i in 0..sessions.length-1:
    s = sessions[i]
    if not isSessionRecord(s): continue
    d = getSessionDisplay(s)
    entries.push({ storedIndex: i, session: s, ...d, registro: numeroFinito(s.creadaEn) })

  ordenar entries con:
    a.hasValidDate != b.hasValidDate → primero la válida
    si ambas válidas:
      a.dateText != b.dateText → la fecha mayor primero
      registro(a) y registro(b) comparables y distintos → el mayor primero
      si no → a.storedIndex - b.storedIndex
    si ambas inválidas:
      registro(a) y registro(b) comparables y distintos → el mayor primero
      si no → a.storedIndex - b.storedIndex
  return entries

function buildSessionViews(sessions, today, limit = 5):
  ordered = orderSessions(sessions)
  total = ordered.length
  main = ordered.slice(0, limit)
  canOpenHistory = total > limit

  months = Map  clave "AAAA-MM" → lista de entradas con fecha válida (ya ordenadas)
  invalidEntries = []
  for e in ordered:
    if e.hasValidDate: months.get(e.dateText.slice(0,7)).push(e)
    else: invalidEntries.push(e)            // ya vienen en orden de registro descendente

  years = []
  for anio in años presentes en months (de mayor a menor):
    meses = []
    for mes in 1..12:
      key = anio + "-" + pad2(mes)
      lista = months.get(key) o []
      count = lista.length
      name = MONTH_NAMES_ES[mes - 1]
      headerText = count == 0 ? name + " " + anio
                 : name + " " + anio + " · " + count + " " + (count == 1 ? "sesión" : "sesiones")
      meses.push({ month: mes, key, name, count, headerText, isEmpty: count == 0,
                   headingId: "mes-" + key, sessions: lista })
    years.push({ year: anio, headerText: "Año " + anio, headingId: "anio-" + anio, months: meses })

  invalid = invalidEntries.length == 0 ? null
          : { headerText: SESSION_TEXTS.invalidGroupTitle,
              headingId: "grupo-sin-fecha", sessions: invalidEntries }

  return { today, total, canOpenHistory, main, history: { years, invalid } }
```

Los años se obtienen de las claves `AAAA` de `months` (solo fechas válidas): un año
intermedio sin sesiones no existe en el mapa y no se muestra.

## 3. Persistencia, identidad de sesiones y eliminación (`app.js`)

- **Sin cambios en los datos.** Se sigue leyendo y escribiendo la clave
  `diarioDeEstudio.sesiones` con el mismo formato y con `cargarSesiones()` /
  `guardarSesiones()` tal como están. El array `sesiones` en memoria conserva también
  los elementos ignorados: no se filtran ni se reescriben.
- **Eliminar por posición guardada (`storedIndex`).** `eliminarSesion` deja de buscar
  por `creadaEn` y pasa a recibir el `storedIndex` de la fila pulsada (cada fila lo
  lleva en `data-indice`). Antes de borrar comprueba que el índice es entero, está en
  rango y que `sesiones[storedIndex]` es una sesión guardada; después hace
  `sesiones.splice(storedIndex, 1)`, guarda con `guardarSesiones()` y repinta. Así se
  borra exactamente una sesión, aunque haya duplicados exactos o `creadaEn` ausente,
  repetido o no numérico, y sin tocar el formato guardado (RF-5).
- **Registrar:** no cambia. Se añade al final del array (con `creadaEn: Date.now()`) y
  se llama a `mostrarSesiones()` y `mostrarRacha()` como hoy (RF-4, RF-6).
- **Fallos de lectura:** `cargarSesiones()` sigue devolviendo `[]` ante JSON corrupto,
  valor que no es un array o excepción. Que un array con elementos ignorados no vacíe el
  diario lo garantiza `orderSessions`, que filtra solo esos elementos. El comportamiento
  de escribir después de un fallo de lectura se hereda sin cambios (fuera de alcance de
  la spec 002).

## 4. Interfaz: HTML, pintado e interacción

### 4.1 Estructura y pintado (`index.html` y `app.js`)

La sección “Sesiones” queda así (se conservan los ids existentes):

```html
<section class="seccion" id="seccion-sesiones" aria-labelledby="sesiones-titulo">
  <h2 id="sesiones-titulo" tabindex="-1">Sesiones</h2>
  <button type="button" class="boton-historial" id="boton-historial"
          aria-expanded="false" aria-controls="historial-sesiones" hidden>
    Ver todas las sesiones
  </button>
  <p class="vacio" id="sin-sesiones">Todavía no has registrado ninguna sesión.</p>
  <ul class="lista-sesiones" id="lista-sesiones"></ul>
  <div class="historial-sesiones" id="historial-sesiones" hidden></div>
</section>
```

- **Estado de apertura:** variable en memoria `historialAbierto = false`. No se guarda
  ni se recuerda entre visitas: al cargar siempre está cerrado (RF-2).
- **`mostrarSesiones()`** sigue siendo el único punto de pintado (se llama al iniciar,
  al registrar y al eliminar). Calcula `views = StudyLogic.buildSessionViews(sesiones,
  fechaDeHoy())` y, según `historialAbierto`:
  - si `views.canOpenHistory` es `false`, fuerza `historialAbierto = false` y oculta el
    botón; si no, lo muestra con el texto `showHistory` u `hideHistory` y
    `aria-expanded="true"/"false"`;
  - con el historial cerrado: pinta solo la lista de `views.main` en `#lista-sesiones`,
    muestra `#sin-sesiones` si `total === 0` y vacía/oculta `#historial-sesiones`;
  - con el historial abierto: oculta `#lista-sesiones` y `#sin-sesiones`, y pinta el
    historial en `#historial-sesiones`.
  Nunca se pintan las dos vistas a la vez y solo se construye la vista visible
  (rendimiento con 500 sesiones, RNF).
- **Fila de sesión:** `crearFilaSesion(entry, grupo)` reutiliza las clases actuales
  (`.sesion`, `.sesion-info`, `.sesion-tema`, `.sesion-fecha`, `.sesion-acciones`,
  `.sesion-minutos`, `.sesion-eliminar`) y el mismo icono SVG fijo. Textos:
  - tema: `entry.themeText`;
  - fecha: `formatearFecha(entry.dateText)` si `hasValidDate`; si no, `SESSION_TEXTS.noDate`
    (“Sin fecha válida”);
  - minutos: `entry.minutesText`;
  - botón: `aria-label = StudyLogic.buildDeleteAriaLabel(entry, fechaFormateadaONull)`,
    `data-indice = entry.storedIndex`, `data-grupo = grupo`. `grupo` vale `"principal"`,
    `"invalido"` o `"mes:2026-12"`.
- **Historial:** para cada año se crea un `<div class="historial-anio" role="group"
  aria-labelledby="anio-2026">` con `<h3 id="anio-2026" tabindex="-1">Año 2026</h3>`
  y, por cada mes, `<div class="historial-mes">` con
  `<h4 id="mes-2026-12" tabindex="-1">Diciembre 2026 · 3 sesiones</h4>` y después:
  - si `isEmpty`: `<p class="historial-mes-vacio">Sin sesiones este mes</p>`;
  - si no: `<ul class="lista-sesiones historial-lista" aria-labelledby="mes-2026-12">`
    con las filas del mes.
  El grupo final, si `views.history.invalid` no es `null`, es
  `<div class="historial-anio historial-sin-fecha" role="group"
  aria-labelledby="grupo-sin-fecha">` con `<h3 id="grupo-sin-fecha" tabindex="-1">
  Sesiones sin fecha válida</h3>` y su `<ul class="lista-sesiones historial-lista"
  aria-labelledby="grupo-sin-fecha">`. Sin recuento (intencional, RF-3).
  Jerarquía: `h2` Sesiones → `h3` año/grupo inválido → `h4` mes.
- **Encabezados enfocables:** las cabeceras reciben foco programático tras eliminar,
  por eso llevan `tabindex="-1"` (no son paradas de `Tab`).

### 4.2 Botón, teclado, Escape y foco

- **Botón:** `#boton-historial` está justo después del `h2` y antes de la lista o del
  estado vacío; es un `<button type="button">` con `aria-expanded` y `aria-controls`.
  Al pulsarlo (ratón, toque, `Enter` o espacio): alterna `historialAbierto`, repinta y
  deja el foco en el botón. El texto visible y el nombre accesible son el mismo
  (`showHistory` / `hideHistory`). `hidden` cuando hay 5 sesiones o menos.
- **Escape:** listener `keydown` en `#seccion-sesiones` (cubre el botón y todo el
  historial, porque el foco está dentro de la sección): si `historialAbierto` y
  `event.key === "Escape"`, cierra el historial, repinta y enfoca el botón. No interfiere
  con el `Escape` del tooltip del mapa (otro listener en `document`).
- **Orden real de `Tab`:** botón del historial → botones de eliminar de la vista visible
  en el orden en que aparecen (vista principal o historial). El foco no se atrapa.
- **Foco tras eliminar:** solo se recoloca si el botón de eliminar pulsado tenía el foco
  (`document.activeElement` antes de repintar). Destino según dónde se eliminó:

| Caso | Destino del foco |
|---|---|
| Vista principal, quedan sesiones | botón de eliminar en la misma posición de la lista; si no existe, el de la posición anterior |
| Vista principal sin sesiones | encabezado “Sesiones” |
| Mes del historial | botón de eliminar en la misma posición del mes; si no, el anterior; si el mes queda vacío, encabezado `h4` del mes |
| “Sesiones sin fecha válida” | botón de eliminar en la misma posición; si no, el anterior; si el grupo desaparece, encabezado “Sesiones” |
| El historial se cierra porque quedan 5 o menos | encabezado “Sesiones” |
| Diario vacío | encabezado “Sesiones” |

  Implementación: antes de repintar se guarda `grupo`, la posición de la fila dentro de
  su `ul` y si el botón tenía el foco; tras `mostrarSesiones()` + `mostrarRacha()` se
  busca el `<ul>` del grupo (`ul[aria-labelledby="mes-2026-12"]`, `#historial-sesiones`,
  o `#lista-sesiones`) y se enfoca el botón `.sesion-eliminar` en
  `min(posición, longitud - 1)`, o el encabezado indicado si no queda ninguno.
- **Conservación al registrar o eliminar con el historial abierto:** se guarda
  `window.scrollY` antes del repintado y se restaura después, porque al añadir o quitar
  filas cambia la altura del documento (RF-4). Si el historial se cierra por bajar a 5,
  no se restaura el scroll de la vista de historial.

### 4.3 Estilos y comportamiento adaptable (`styles.css`)

- **Reutilización:** las filas del historial usan las mismas clases `.lista-sesiones`,
  `.sesion`, etc., ya existentes (lista de filas separadas por `--linea`, sin tarjetas).
  El botón `.boton-historial` toma el tratamiento de `.boton-objetivo` (variables,
  radio, borde, foco visible) y se añade a la regla de `prefers-reduced-motion` si lleva
  transición.
- **Encabezados:** `h3` de año y `h4` de mes con `--serif`, tamaños decrecientes,
  separadores con `--linea`, sin anchos fijos y con `overflow-wrap: anywhere`; el aviso
  `.historial-mes-vacio` con estilo sobrio tipo `.vacio`. Los encabezados enfocables
  deben mostrar foco visible (outline/box-shadow con `--mostaza-oscuro`, como
  `.boton-principal:focus-visible`).
- **`hidden`:** no se define `display` en `.historial-sesiones` (o se añade
  `.historial-sesiones[hidden] { display: none; }`) para que `hidden` siga ocultándolo,
  igual que la excepción que ya existe en `.mapa-calor [hidden]`.
- **Tamaños de botón:** se conservan los actuales: 34 × 34 px en escritorio y 38 × 38 px
  en el `@media (max-width: 420px)` existente; no se cambia ni el corte ni el tamaño.
- **Responsive:** una sola columna; en 280, 320, 375 y 421 px y escritorio no hay
  desbordamiento horizontal de la página; los encabezados y el recuento hacen salto de
  línea sin recortarse; al 200 % de zoom se mantiene la legibilidad.
- **`forced-colors`:** en `@media (forced-colors: active)` se usan colores del sistema y
  contornos/outlines visibles para los encabezados, el aviso de mes vacío y el foco de
  encabezados y botones.
- **Transiciones:** se respeta `prefers-reduced-motion` como en el resto del archivo.

## 5. Integración con lo existente y cobertura de requisitos

| RF | Dónde se cubre |
|---|---|
| RF-1 | `orderSessions`, `buildSessionViews` (`main`, `total`), `getSessionDisplay`, `buildDeleteAriaLabel`; pintado de `#lista-sesiones` con máximo 5 filas; fila con tema, fecha o “Sin fecha válida” y minutos o “Sin minutos válidos”; botón de eliminar con confirmación. |
| RF-2 | `canOpenHistory`; botón `#boton-historial` tras el `h2`, textos `showHistory`/`hideHistory`, `aria-expanded`, `aria-controls`, `hidden`; alternancia de vistas; `Escape` en la sección; cierre forzado al bajar a 5; historial siempre cerrado al cargar. |
| RF-3 | `buildSessionViews.history`: años del más reciente al más antiguo, 12 meses por año, encabezados `Año AAAA` y “Mes AAAA · N sesión/es”, meses vacíos con aviso, recuentos, `history.invalid` sin recuento, ids y asociaciones `aria-labelledby`, `tabindex="-1"` en encabezados. |
| RF-4 | `mostrarSesiones()` tras registrar y eliminar; `guardarSesiones()` intacto; actualización de recuentos al eliminar sesiones válidas; conservación de `historialAbierto` y de `window.scrollY`; tabla de foco tras eliminar. |
| RF-5 | `isSessionRecord` y filtrado sin borrar; `SESSION_TEXTS` y `getSessionDisplay`; `history.invalid`; fechas futuras incluidas en su mes y en el recuento; eliminación por `storedIndex` (duplicados, `creadaEn` ausente/no numérico). |
| RF-6 | No se tocan clave, formato, `cargarSesiones`, `guardarSesiones`, racha, mejor racha, 7 días, semana, mes, mapa de calor ni objetivo; `mostrarRacha()` sigue llamándose igual. |
| RF-7 | CSS del botón y los encabezados; reutilización de la fila `.sesion`; botones 34 × 34 / 38 × 38 px; una columna y sin desbordamiento en 280–1280 px; zoom 200 %; `forced-colors`. |
| RNF | Accesibilidad (§4.2 y §4.3), rendimiento (solo se pinta la vista visible), funcionamiento local (sin módulos ni `fetch`), integridad, idioma, consistencia visual, privacidad y mantenibilidad (§2, §7). |

Lo que **no** cambia: `mostrarSesiones()` mantiene su nombre y sus tres llamadas; el
formulario `#form-sesion`, sus validaciones, el `confirm("¿Eliminar esta sesión?")`, la
clave y el formato de sesiones, el objetivo, `mostrarRacha()`, `renderHeatMap()` y los
tests existentes (19 en verde).

## 6. Decisiones técnicas y alternativas descartadas

| Decisión | Por qué | Alternativa descartada |
|---|---|---|
| Lógica nueva en `logic.js` (mismo `StudyLogic`) + tests en `tests/study-logic.test.js` | Funciona con `file://`, se prueba con `node --test` sin dependencias y sin crear archivos nuevos. | Nuevo archivo `sessions-logic.js` y nuevo archivo de tests (archivos nuevos y permiso innecesario); lógica dentro de `app.js` (no testeable en Node). |
| `orderSessions` ordena con desempate explícito por `storedIndex` | Es determinista aunque `creadaEn` falte, se repita o no sea numérico, y no depende de la estabilidad del algoritmo de ordenación. | Confiar en `sort` estable con comparador `0` (implícito y frágil); usar `toLocaleCompare` de fechas (más lento e innecesario con `AAAA-MM-DD`). |
| Eliminar por `storedIndex` en lugar de buscar por `creadaEn` | Borra exactamente una sesión y la confirmada, también con duplicados; funciona sin `creadaEn`. | Buscar por `creadaEn` (borra el primer duplicado, puede no ser el confirmado); añadir un id nuevo a las sesiones (rompe el formato guardado). |
| `buildSessionViews(sessions, today, limit)` devuelve todo lo que la interfaz pinta | Un único punto puro con tests; `app.js` solo crea nodos con los textos calculados. | Calcular orden, grupos y encabezados en `app.js` (duplicación y difícil de probar). |
| `MONTH_NAMES_ES` fija para los encabezados | Encabezados deterministas e independientes del ICU del navegador; tests exactos. | `Intl.DateTimeFormat` para meses y recuentos (depende del entorno; la fecha de cada fila sigue con `formatearFecha`). |
| `today` se acepta pero no filtra fechas futuras | Cumple el contrato de lógica pura de la spec y las pruebas fijan que las futuras válidas se muestran (RF-3, RF-5). | Filtrar futuras en la lógica (contradiría la spec); no recibir `today` (se aparta de §6.1). |
| Un solo `mostrarSesiones()` con estado `historialAbierto` | Conserva los tres puntos de llamada actuales y evita estados desincronizados. | Renderizar dos veces o repintar el historial por separado (más fácil de desincronizar). |
| Se pinta solo la vista visible (principal o historial) | Carga inicial y registro rápidos con 500 sesiones; menos nodos en el DOM. | Pintar siempre ambas y ocultar una (hasta 500 filas extra en cada cambio). |
| Encabezados con `tabindex="-1"` y `role="group"` con `aria-labelledby` | Permiten foco programático tras eliminar y asocian encabezado y contenido sin añadir paradas de `Tab`. | `tabindex="0"` en encabezados (paradas de `Tab` innecesarias); `<section>` anidadas (exceso de regiones). |
| Guardar y restaurar `window.scrollY` al repintar con el historial abierto | Evita saltos de desplazamiento al añadir/quitar filas. | No tocar el scroll (la página salta al cambiar la altura). |

## 7. Estrategia de pruebas

### 7.1 Automatizadas (`node --test`)

Se amplía `tests/study-logic.test.js` (sin archivos nuevos) con `node:test` y
`node:assert/strict`. Los 19 tests actuales deben seguir en verde; `node --test` es
puerta antes de avanzar a la interfaz.

- **Sesiones guardadas e ignoradas:** `isSessionRecord` con objeto, `null`, cadena,
  número, booleano y lista; array con elementos ignorados no vacía el diario ni cuenta
  para el umbral; `sessions` no-array o `null`/`undefined` → vistas vacías sin lanzar.
- **Valores seguros:** tema ausente, cadena vacía, solo espacios, número → “Sin tema”;
  minutos ausentes, `"45"`, `null`, `undefined`, `NaN`, `Infinity`, `0`, negativos →
  “Sin minutos válidos”; `45` → `"45 min"`; fechas inválidas (`2026-02-30`,
  `2026-12-20T10:00`, `20/12/2026`, `2026-1-01`, `20261220`, `null`) → `hasValidDate`
  falso; `2024-02-29` válido.
- **Nombre accesible de eliminar:** los cuatro formatos (con tema y fecha válida; con
  tema y fecha inválida; sin tema y con fecha; sin tema ni fecha).
- **Orden y desempate:** fecha descendente; a igual fecha, `creadaEn` descendente;
  `creadaEn` ausente, repetido, `NaN`, `Infinity`, cadena o `null` → decide la posición
  guardada; válidas siempre antes que inválidas; inválidas por `creadaEn` descendente y
  desempate por posición; duplicados exactos conservados en su orden guardado.
- **Recorte y umbral:** 0, 1, 5, 6 y 500 sesiones → `main.length`, `total` y
  `canOpenHistory` (`false` con 5, `true` con 6); 4 sesiones + 10 ignorados → sin botón.
- **Agrupación:** años del más reciente al más antiguo; años con solo fechas futuras
  válidas; años intermedios sin sesiones ausentes (2024 y 2026 sin 2025); 12 meses
  por año de Enero a Diciembre; meses vacíos con `isEmpty` y `headerText` sin recuento;
  recuento singular/plural (`"· 1 sesión"`, `"· 3 sesiones"`); futuras válidas contadas
  en su mes; sesiones del mismo día agrupadas; cambio de año y 29 de febrero.
- **Grupo “Sesiones sin fecha válida”:** `null` sin sesiones inválidas; presente si las
  hay; no entra en ningún mes ni año; orden por registro; ausente cuando no queda
  ninguna; `canOpenHistory` cuenta también estas sesiones.
- **`today` no filtra:** con `today` anterior a una sesión válida futura, esa sesión
  sigue apareciendo en su mes y en el recuento.
- **Encabezados:** `"Año 2026"`, `"Diciembre 2026 · 3 sesiones"`, `"Enero 2026 · 1
  sesión"`, `"Diciembre 2026"` (vacío); ids `anio-2026`, `mes-2026-12`,
  `grupo-sin-fecha`.
- **Volumen:** 500 sesiones repartidas en 3 años se agrupan correctamente y sin lanzar.

### 7.2 Verificación manual con Chrome DevTools

- Abrir `index.html` con `file://` (doble clic) y consola limpia; datos de prueba en un
  contexto aislado, sin tocar los reales.
- Regresión: registrar, eliminar (con `confirm`), racha, mejor racha, tira de 7 días,
  minutos de la semana, días del mes, mapa de calor y objetivo siguen igual.
- Vista principal con 0, 1, 5, 6 y muchas sesiones: filas mostradas, orden, ausencia o
  presencia del botón, estado vacío.
- Botón: “Ver todas las sesiones” ↔ “Ocultar historial” con ratón, teclado (`Enter`,
  espacio) y toque; `aria-expanded` en el inspector de accesibilidad; alternancia de
  vistas; `Escape` con el foco en el historial y en el botón; recarga → cerrado.
- Historial: años, 12 meses, encabezados con recuento y sin recuento, “Sin sesiones este
  mes”, grupo “Sesiones sin fecha válida”, jerarquía de encabezados y asociaciones
  (`aria-labelledby`), orden de lectura.
- Registrar con el historial abierto (aparece en su mes, recuento +1, no se cierra ni
  salta el scroll) y cerrar después (vista principal con las 5 más recientes).
- Eliminar desde la vista principal, desde un mes, desde una última sesión del mes,
  desde “Sesiones sin fecha válida” (el grupo desaparece), hasta 5 sesiones (se cierra el
  historial y desaparece el botón) y hasta 0: foco en el elemento indicado en §4.2 y
  recuentos del mes correctos.
- Datos límite en localStorage: fechas inválidas, futuras válidas, temas vacíos o con
  solo espacios, minutos `"45"`/`null`/`0`/negativos, `creadaEn` ausente o repetido,
  duplicados exactos, `null` y cadenas mezclados en el array, JSON corrupto; comprobar
  que los datos guardados no se modifican y que los ignorados siguen ahí.
- Anchos 280, 320, 375, 421 px y escritorio (con `Emulation.setDeviceMetricsOverride`,
  no capturas `--window-size`): una columna, sin desbordamiento horizontal, encabezados
  completos, botones de eliminar de 38 × 38 px en móvil y 34 × 34 px por encima de 420 px.
- Zoom al 200 % `forced-colors` (emulado en DevTools): legibilidad, sin recortes y foco
  visible en encabezados y botones.
- Rendimiento: con 500 sesiones en varios años en `localStorage`, abrir el historial y
  registrar/eliminar tarda menos de 200 ms (medido con `performance.now()` en la consola).
- Cerrar con `node --test` en verde y `MEMORY.md` actualizado.

## 8. Riesgos y puntos de atención

- **`hidden` pisado por CSS:** no dar `display` a `.historial-sesiones` sin la regla
  `[hidden] { display: none; }`; comprobar que alternar `hidden` oculta de verdad.
- **Índices obsoletos:** `storedIndex` caduca si se modifica `sesiones` sin repintar; la
  precondición es que toda modificación llama a `mostrarSesiones()` (registrar y
  eliminar ya lo hacen). La comprobación de rango y tipo en `eliminarSesion` evita
  borrar algo incorrecto si el índice ya no es válido.
- **Foco tras eliminar:** el destino debe calcularse **después** de repintar y con las
  listas ya en el DOM; nunca reutilizar referencias a nodos anteriores.
- **Doble `Escape`:** el listener del tooltip del mapa sigue en `document`; el del
  historial va en `#seccion-sesiones` y no debe detener la propagación del otro.
- **Crecimiento del historial:** con 500 sesiones el DOM del historial es grande; solo
  se construye cuando está abierto y se reemplaza entero al actualizar (como el mapa).
- **Sin archivos nuevos y sin tocar datos:** cualquier tentación de crear un archivo o
  cambiar la forma guardada queda fuera de la spec 002 (preguntar antes).
