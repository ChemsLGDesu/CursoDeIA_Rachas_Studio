# Plan técnico — Mapa de calor de constancia

Plan de implementación de `specs/001-heat-map/spec.md`. Respeta
`docs/constitution.md`: HTML, CSS y JS puros; sin dependencias ni build; lógica pura
sin DOM ni `localStorage`, con `(sesiones, objetivo, hoy)` como parámetros; datos
existentes intactos y pruebas con `node --test` como puerta antes de avanzar.

## 1. Archivos y responsabilidades

| Archivo | Acción | Responsabilidad |
|---|---|---|
| `logic.js` | Crear | Lógica pura del mapa: fechas locales, validación de objetivo y sesiones, agrupación diaria, porcentajes, niveles, periodo de 52 semanas, etiquetas de mes y estado vacío. Sin DOM ni `localStorage`. |
| `tests/study-logic.test.js` | Crear | Pruebas unitarias con `node:test` y `node:assert/strict` sobre `logic.js`. Sin navegador. |
| `index.html` | Modificar | Añadir la sección del mapa entre `.racha` y `.hoja`; cargar `logic.js` antes de `app.js` con `<script src="logic.js"></script>`. |
| `app.js` | Modificar | Persistencia del objetivo, lectura de sesiones, pintado del mapa, controles de objetivo, tooltip, teclado, táctil, scroll, foco y región `aria-live`. Reutiliza `cargarSesiones()` y los puntos de repintado existentes. |
| `styles.css` | Modificar | Estilos del mapa, cuadrícula de 52 columnas, etiquetas fijas de días, etiquetas de meses, rampa de niveles, leyenda, hoy/foco, tooltip, scroll interno, zoom y contraste forzado. |
| `MEMORY.md` | Modificar al terminar | Estado y decisiones del plan/implementación. No se toca `AGENTS.md`: no hay reglas nuevas permanentes. |

`index.html` no usa `type="module"`: sigue funcionando con doble clic (`file://`).

## 2. Lógica pura (`logic.js`)

`logic.js` es un script clásico con un envoltorio mínimo que expone la API en
`globalThis.StudyLogic` para el navegador y en `module.exports` para Node. Los
identificadores nuevos van en inglés (constitución, principio 6); los textos visibles
y las etiquetas fijas en español.

### 2.1 Constantes y funciones

| Función / constante | Responsabilidad | RF |
|---|---|---|
| `DEFAULT_GOAL_MINUTES = 60`, `GOAL_MIN = 1`, `GOAL_MAX = 1440`, `WEEKS = 52` | Valores fijos de la spec. | RF-1, RF-4 |
| `LEVEL_LABELS` | Vocabulario fijo de niveles 0–6: `Nivel 0 (sin estudio)`, `Nivel 1 (muy bajo)`, …, `Nivel 6 (superado 150 % o más)`. | RF-3, RF-6 |
| `MONTH_LABELS_ES` | `ene`, `feb`, `mar`, `abr`, `may`, `jun`, `jul`, `ago`, `sep`, `oct`, `nov`, `dic`. | RF-7 |
| `toLocalDateText(date)` | Fecha local `"AAAA-MM-DD"` con `getFullYear()`, `getMonth() + 1`, `getDate()`. Nunca `toISOString()`. | RF-1, fechas |
| `isValidDateText(value)` | Cadena estricta `AAAA-MM-DD` que además existe en el calendario local (rechaza `2026-02-30`, barras, horas, etc.). | RF-2, RF-10 |
| `addDays(dateText, amount)` | Suma/resta días con `setDate(getDate() ± n)` a las 12:00 locas; sin milisegundos de 24 h. | RF-1, DST |
| `startOfWeek(dateText)` | Lunes de la semana natural que contiene la fecha. | RF-1 |
| `weekdayIndex(dateText)` | Lunes = 0 … domingo = 6. | RF-1, RF-7 |
| `parseGoal(rawValue)` | Valida entero entre 1 y 1440: acepta número entero o texto de solo dígitos (con espacios extremos recortados). Rechaza vacío, decimal, signo, `0`, negativo, `>1440`, `NaN`, `Infinity`. Devuelve `{ valid, value }`. | RF-4 |
| `resolveGoal(rawValue)` | Distingue ausente (`null`/`undefined` → 60, `status: "missing"`), válido (`"ok"`) e inválido o ilegible (`60` en memoria, `status: "invalid"`). No escribe nada. | RF-4, RF-10 |
| `isValidMinutes(value)` | `typeof value === "number" && Number.isFinite(value) && value > 0`. | RF-2 |
| `summarizeDays(sessions, today)` | Agrupa por fecha local válida hasta `today`; por día devuelve `{ hasRecords, totalMinutes }`. `hasRecords` cuenta cualquier registro con fecha válida, aunque sus minutos sean inválidos; `totalMinutes` solo suma minutos válidos. Descarta fechas inválidas y futuras. | RF-2, RF-5, RF-10 |
| `percentageOf(totalMinutes, goal)` | Porcentaje exacto `totalMinutes * 100 / goal`, sin redondear. | RF-3 |
| `levelForPercentage(percentage)` | Aplica las fronteras exactas: 0, 1 (`>0 y <25`), 2 (`≥25 y <50`), 3 (`≥50 y <75`), 4 (`≥75 y <100`), 5 (`≥100 y <150`), 6 (`≥150`). | RF-3 |
| `formatPercent(totalMinutes, goal)` | `"0 %"` si el total es 0; `"<1 %"` si hay minutos positivos y `Math.round` da 0; en otro caso `${Math.round(exacto)} %`, sin tope en 100 % (p. ej. `"248 %"`). | RF-6 |
| `buildMonthLabels(firstMonday)` | Una etiqueta por mes presente en las 364 fechas: el mes del primer día del periodo en la columna 0 si su día 1 queda antes del periodo, y cada día 1 en su columna. Sin duplicados y en orden cronológico. | RF-7 |
| `buildHeatMap(sessions, goal, today)` | Orquestador puro: devuelve periodo, 52 columnas, 364 celdas, etiquetas de mes y `hasAnyValidSession`. | RF-1 a RF-3, RF-5, RF-7, RF-8, RF-9 |

`buildHeatMap` asume `today` válido y `goal` ya resuelto (1–1440); la interfaz siempre
pasa el resultado de `resolveGoal` o de un guardado válido. Aun así, normaliza
`sesiones` no-array a `[]` y nunca lanza por datos corruptos.

### 2.2 Forma del resultado

```text
{
  today, goal, firstMonday, currentWeekStart,
  columns: [{ weekStart, days: [7 celdas] }],   // 52 columnas
  days: [364 celdas en orden cronológico],
  monthLabels: [{ month: "2026-12", label: "dic", column: 0..51 }],
  hasAnyValidSession: boolean
}
```

Cada celda contiene:

```text
{
  date, column, row, isToday, isFuture,
  status: "no-session" | "no-valid-minutes" | "available" | "future",
  hasRecords, totalMinutes, level (0..6),
  percentageExact, percentageRounded, percentText
}
```

- `future` tiene prioridad sobre cualquier otro estado: fecha posterior a `today`.
- Sin registros con fecha válida → `no-session`; con registros pero suma válida 0 →
  `no-valid-minutes`; con minutos válidos → `available`.
- `level` es 0 en los dos estados sin minutos; `hasAnyValidSession` solo es `true` si
  alguna celda hasta `today` dentro del periodo tiene `totalMinutes > 0`.

### 2.3 Algoritmo del mapa (pseudocódigo)

```text
function buildHeatMap(sessions, goal, today):
  currentWeekStart = startOfWeek(today)              // lunes de la semana en curso
  firstMonday = addDays(currentWeekStart, -51 * 7)   // 51 semanas completas antes
  daily = summarizeDays(sessions, today)
  columns = []
  days = []
  monthLabels = buildMonthLabels(firstMonday)

  for column in 0..51:
    weekStart = addDays(firstMonday, column * 7)
    weekDays = []
    for row in 0..6:
      date = addDays(weekStart, row)
      if date > today:
        cell = { date, column, row, isFuture: true, isToday: false,
                 status: "future", level: 0, totalMinutes: 0, ... }
      else:
        record = daily.get(date) o { hasRecords: false, totalMinutes: 0 }
        if record.totalMinutes > 0:
          pct = percentageOf(record.totalMinutes, goal)
          status = "available"; level = levelForPercentage(pct)
        else if record.hasRecords:
          pct = 0; status = "no-valid-minutes"; level = 0
        else:
          pct = 0; status = "no-session"; level = 0
        cell = { date, column, row, isFuture: false, isToday: date == today,
                 status, hasRecords: record.hasRecords,
                 totalMinutes: record.totalMinutes, level,
                 percentageExact: pct, percentageRounded: Math.round(pct),
                 percentText: formatPercent(record.totalMinutes, goal) }
      weekDays.push(cell); days.push(cell)
    columns.push({ weekStart, days: weekDays })

  hasAnyValidSession = days.some(cell => cell.totalMinutes > 0)
  return { today, goal, firstMonday, currentWeekStart, columns, days,
           monthLabels, hasAnyValidSession }
```

`buildMonthLabels` recorre las 364 fechas; añade la etiqueta del primer mes en la
columna 0 (mes parcial inicial) y una etiqueta para cada fecha cuyo día sea 1, usando
la columna de esa fecha. Así toda etiqueta queda anclada a la columna del día 1 cuando
ese día está en el periodo y nunca falta el primer mes visible.

## 3. Persistencia y objetivo (`app.js`)

- Las sesiones siguen en `diarioDeEstudio.sesiones`, con el mismo formato y sin
  escribir desde el mapa. Se reutiliza `cargarSesiones()`: JSON corrupto, no-array o
  excepción → `[]`, sin borrar ni sobrescribir.
- El objetivo se guarda en una clave nueva e independiente,
  `diarioDeEstudio.objetivo`, como texto entero (`"60"`). No se incrusta en las
  sesiones ni se usa JSON: un valor corrupto se detecta con `parseGoal` sin riesgo de
  romper las sesiones.
- Al iniciar, se leen sesiones y objetivo por separado. Para el objetivo:
  1. `getItem` en `try/catch`; si lanza, se trata como ilegible.
  2. `resolveGoal(raw)`: `missing` → 60 sin aviso; `invalid` → 60 en memoria, aviso
     visible y en `aria-live`, sin borrar ni sobrescribir la clave; `ok` → valor.
  3. Un fallo o valor inválido de sesiones nunca cambia el objetivo; uno del objetivo
     nunca cambia las sesiones.
- El objetivo actual vive en una variable en memoria (`currentGoal`). Al guardar:
  se valida con `parseGoal`; si falla, se mantiene el anterior y se muestra error.
  Si es válido, se actualiza la memoria, se intenta `setItem` y, si este lanza, se
  conserva durante la visita y se avisa de que no se ha guardado.
- El campo numérico y el botón “Guardar objetivo” van en un `<form>` con `Enter`;
  perder el foco no guarda. El objetivo visible se muestra como “Objetivo diario:
  N min”. El campo no se sobrescribe al repintar por una sesión.
- Al guardar un objetivo válido se llama solo a `renderHeatMap({ refreshToday: false })`:
  no se recalcula `today` ni el periodo, solo niveles y porcentajes. Al registrar o
  eliminar sesiones se recalcula con `refreshToday: true` (nuevo `today` local).

## 4. Interfaz: HTML, pintado e interacción

### 4.1 Estructura y pintado

La sección `<section class="mapa-calor">` se inserta después de `.racha` y antes de
`.hoja`. Contiene título, control de objetivo, mensaje de estado vacío, contenedor
con scroll horizontal, leyenda y un único tooltip.

- **Cabecera del mapa**: título “Mapa de calor”, objetivo visible, campo numérico
  (`min=1 max=1440 step=1`), botón “Guardar objetivo”, mensaje de error/estado y
  región `aria-live="polite"` para anunciar resultado o error del objetivo.
- **Estado vacío**: `<p>` con el texto exacto `Aún no hay sesiones en este periodo de
  52 semanas.`, visible solo cuando `hasAnyValidSession` es `false`. Aunque esté
  visible se pintan las 52 columnas, etiquetas, leyenda y objetivo.
- **Cuadrícula**: 7 filas (días) × 52 columnas (semanas). Cada fila tiene su etiqueta
  de día (`L`, `M`, `X`, `J`, `V`, `S`, `D`) fija a la izquierda y 52 celdas
  `button` con `role="gridcell"` dentro de un `role="grid"`. Cada celda lleva
  `data-date`, `data-row`, `data-column`, `aria-label` completo y `tabindex` (solo
  una celda con `0`, el resto `-1`).
- **Etiquetas de mes**: fila encima de la cuadrícula, alineada con las 52 columnas,
  generada desde `monthLabels`. Texto en minúscula (`ene`…`dic`) como excepción
  explícita; se desplaza con las columnas. Se reserva espacio a la derecha para que
  la última etiqueta no se recorte y las etiquetas empiezan en su columna para no
  solaparse (los meses distan al menos 4 columnas).
- **Celdas**: color según `level` (rampa dorado/mostaza); hoy con contorno visible aunque no
  tenga sesión; foco con contorno visible; celdas futuras con apariencia no
  disponible. El color nunca es la única información: el `aria-label` y el tooltip
  llevan fecha, minutos/estado, porcentaje y nivel.
- **Leyenda**: exactamente 7 muestras en orden `Menos [0][1][2][3][4][5][6] Más`;
  la primera es la celda vacía (nivel 0) y las demás los niveles 1–6. Siempre visible,
  aunque todos los días tengan el mismo nivel. Cada muestra tiene nombre accesible
  con su vocabulario fijo.
- **Nombres accesibles**: fecha completa en español + minutos (`"120 min"`) o estado
  (`"sin sesión"` / `"sin minutos válidos (0 min)"` / `"no disponible"`) + porcentaje
  visible + nivel con vocabulario fijo. Para fechas futuras: fecha + “no disponible”.
- **Repintado dirigido**: `renderHeatMap({ refreshToday })` guarda antes de repintar
  `scrollLeft`, la fecha enfocada y la fecha del tooltip abierto; reconstruye las
  celdas desde `buildHeatMap`; restaura `scrollLeft`; si la fecha enfocada o del
  tooltip sigue en el periodo, enfoca/abre la nueva celda de esa fecha y actualiza su
  contenido; si ya no está, cierra el tooltip. El primer pintado, tras insertar el
  DOM, coloca `scrollLeft = scrollWidth - clientWidth` para arrancar en la semana en
  curso (extremo derecho) cuando hay desbordamiento.

### 4.2 Interacción y accesibilidad

- **Ratón**: `pointerenter`/`pointerleave` con puntero tipo ratón muestra/oculta el
  tooltip; `focusin` por teclado muestra la misma información.
- **Teclado**: una sola parada de Tab (roving `tabindex`; inicial en hoy). Flechas
  izquierda/derecha cambian de semana y arriba/abajo de día, con tope en los bordes
  sin dar la vuelta. `Inicio` y `Fin` llevan a la primera y última columna de la fila
  actual. Al mover el foco se actualiza el tooltip y, si la celda queda fuera de la
  parte visible, se ajusta `scrollLeft` del contenedor para mostrarla sin desplazar
  la página.
- **Táctil**: `pointerdown` guarda la celda y la posición; si hay arrastre o evento
  de scroll se cancela la intención de toque. Un toque sin arrastre abre el tooltip
  fijo en esa celda o lo mueve a ella; tocar la misma celda, tocar fuera del mapa o
  pulsar `Escape` lo cierra. Un arrastre/scroll horizontal no abre el tooltip.
- **Tooltip**: un único elemento dentro de `.mapa-calor`, posicionado respecto a la
  sección (no dentro del contenedor con scroll para que no lo recorte), anclado a la
  celda activa y limitado al ancho de la sección. Muestra fecha completa, minutos o
  estado, porcentaje y nivel con vocabulario fijo. Se reposiciona si la sección se
  desplaza o cambia de tamaño.
- **Estado vacío**: el mensaje se alterna con `hidden` y el mapa sigue operativo.
- **Zoom 200 % y contraste forzado**: textos con salto de línea, sin recortes; en
  `@media (forced-colors: active)` se usan colores del sistema y contornos/outlines
  visibles para hoy y foco; la información sigue disponible por texto en tooltip y
  nombre accesible.

### 4.3 Estilos y comportamiento adaptable

- Contenedor del mapa con `min-width: 0; max-width: 100%` para no desbordar la
  página; el único scroll horizontal es `.mapa-scroll` con `overflow-x: auto`.
- Celdas de `12px × 12px` (mínimo exigido 11 px) y separación `2px` (mínimo 2 px),
  con variables CSS para ajustar sin bajar de los mínimos. Etiquetas de día con
  `position: sticky; left: 0` y fondo de tarjeta; etiquetas de mes normales para que
  se desplacen con sus columnas.
- El mapa lee y reutiliza directamente las variables, tipografías, bordes, radios y
  sombras de `styles.css` (`--papel`, `--hoja`, `--tinta`, `--tinta-suave`, `--verde`,
  `--crema`, `--crema-suave`, `--mostaza`, `--mostaza-oscuro`, `--linea`, `--radio`,
  `--sombra-dura`, `--serif`, `--sans`). Se pinta como una tarjeta de métricas de
  progreso con el mismo tratamiento verde bosque de `.racha`, su borde y su sombra.
  La celda vacía es neutra y sutil sobre ese fondo; la rampa de 6 niveles usa la gama
  dorado/mostaza del acento actual (`--mostaza`/`--mostaza-oscuro`) con pasos de
  opacidad o mezcla que mantengan contraste suficiente en todos los niveles. En
  `forced-colors` se usan colores del sistema y los niveles se distinguen por texto y
  contornos, no solo por color. Se mantiene el corte móvil en 420 px.
- El mapa se ve correctamente desde menos de 320 px hasta escritorio, con referencia
  en 375 px, y en 421 px ya aplica el mismo comportamiento de scroll interno. No hay
  desbordamiento horizontal de la página.

## 5. Integración con lo existente y cobertura de requisitos

| RF | Dónde se cubre |
|---|---|
| RF-1 | `startOfWeek`, `addDays`, `buildHeatMap`; 52 columnas y 7 filas; `renderHeatMap` con `refreshToday`. |
| RF-2 | `isValidMinutes`, `isValidDateText`, `summarizeDays`; descarte por sesión, suma por día, futuras ignoradas y distinción `no-session`/`no-valid-minutes`. |
| RF-3 | `percentageOf` exacto y `levelForPercentage` con fronteras; vocabulario `LEVEL_LABELS`. |
| RF-4 | `parseGoal`, `resolveGoal`; control de objetivo, guardado independiente y avisos; `renderHeatMap(false)` al cambiar objetivo. |
| RF-5 | `mostrarRacha()` existente sigue siendo el punto de repintado tras registrar/eliminar y llama a `renderHeatMap(true)`; no se usa el mapa para otros totales. |
| RF-6 | Tooltip, nombres accesibles, teclado, táctil, foco/scroll, `aria-live`, contraste y zoom. |
| RF-7 | `MONTH_LABELS_ES`, `buildMonthLabels`, etiquetas de días, leyenda de 7 muestras y contorno de hoy. |
| RF-8 | `hasAnyValidSession`, texto vacío exacto y renderizado completo de 52 columnas/etiquetas/leyenda/objetivo. |
| RF-9 | CSS de scroll interno, sticky, celdas/separación mínimas, scroll inicial a la derecha y conservación de scroll. |
| RF-10 | Clave de objetivo independiente, lectura robusta, sin sobrescribir datos corruptos y sin modificar sesiones. |

No se cambia el esquema de sesiones, la racha, la mejor racha, la tira de 7 días, los
minutos semanales ni los días del mes. `mostrarMapa` es adicional y de solo lectura.

## 6. Decisiones técnicas y alternativas descartadas

| Decisión | Por qué | Alternativa descartada |
|---|---|---|
| `logic.js` clásico con exportación a `globalThis` y `module.exports` | Funciona con `file://` y permite `require` en `node --test` sin módulos ES, build ni dependencias. | `type="module"` (falla con `file://` por CORS); lógica dentro de `app.js` (toca DOM al cargar y no es testeable en Node); duplicar lógica en tests (se desincroniza). |
| Fechas como texto `"AAAA-MM-DD"` con calendario local a mediodía (`setDate`) | Evita desplazamientos UTC y cambios de hora; `hoy` siempre es parámetro. | `toISOString()`, `new Date("AAAA-MM-DD")` y aritmética de `86400000` ms (se desplazan o fallan en DST). |
| Un único `buildHeatMap` puro y una interfaz que solo pinta | Centraliza reglas de periodo, niveles y porcentajes; tests deterministas y UI simple. | Calcular niveles en manejadores/DOM (duplicación y difícil de probar). |
| Clave `diarioDeEstudio.objetivo` como texto entero independiente | No toca el formato de sesiones; un valor corrupto se aísla y se puede avisar sin sobrescribir. | Guardar el objetivo junto a las sesiones (rompe formato y arriesga datos); JSON (más modos de fallo sin beneficio). |
| Reconstruir las celdas en cada actualización y restaurar estado por fecha | 364 celdas son pequeñas; evita errores de actualización parcial y conserva foco, tooltip y scroll. | Actualización incremental de celdas (más compleja y propensa a desincronizar tooltip/foco). |
| `role="grid"` con roving `tabindex` y botones reales | Una sola parada de Tab, foco nativo visible y nombres accesibles; flechas e Inicio/Fin controlados. | 364 paradas de Tab (inutilizable); `aria-activedescendant` sin foco real (peor soporte y tooltip). |
| Scroll horizontal interno con etiquetas de día `sticky` | Mantiene la página sin desbordes y los días siempre visibles; cumple mínimo de celda. | Scroll de toda la página; reducir celdas por debajo de 11 px (ilegibles); quitar columnas (incumple 52). |
| Un solo tooltip posicionado fuera del contenedor con scroll | Evita recortes y 364 nodos; sirve para ratón, teclado y táctil con estado persistente. | `title` nativo (no accesible/táctil); un tooltip por celda (pesado y se recorta). |
| Etiquetas de mes alineadas al inicio de su columna | Evita solapamiento y recorte, y se desplazan con sus columnas. | Centrarlas (se solapan); fijarlas fuera del scroll (se desalinean). |

## 7. Estrategia de pruebas

### 7.1 Automatizadas (`node --test`)

Archivo `tests/study-logic.test.js`, usando `node:test` y `node:assert/strict`; sin
paquetes externos. `node --test` debe ejecutarse antes de dar la tarea por terminada y
no puede quedar ningún test en rojo.

- **Fechas**: formato válido/ inválido (`2026-02-30`, barras, hora, vacío), año
  bisiesto con 29 de febrero, cruce de año, `addDays` con `setDate`, lunes/domingo,
  `toLocalDateText` a las 00:30 y 23:30 (sin corrimiento UTC) y fechas de cambio de
  hora de marzo/octubre.
- **Objetivo**: válidos `1`, `60`, `1440`; rechazo de vacío, texto, decimal, signo,
  `0`, negativo, `>1440`, `NaN`, `Infinity`; `resolveGoal` para ausente, válido y
  corrupto.
- **Sesiones y minutos**: suma de varias sesiones en un día; descarte por sesión de
  minutos inválidos (`"45"`, `null`, `undefined`, `NaN`, `Infinity`, `0`, negativos);
  fechas inválidas; mezcla válidas/inválidas; fechas futuras (incluido reloj atrasado);
  estado `no-session` frente a `no-valid-minutes`; sesiones fuera del periodo.
- **Fronteras y porcentajes**: `0`, `<1 %` (p. ej. 1 min con objetivo 1440),
  `24 %`, `25 %`, `49 %`, `50 %`, `74 %`, `75 %`, `99 %`, `100 %`, `149 %`, `150 %`,
  `248 %`; nivel correcto en cada frontera y porcentaje visible con `Math.round`, sin
  tope en 100 %.
- **Periodo**: 52 columnas y 364 celdas con `hoy` lunes y con `hoy` domingo; primera
  columna es el lunes 51 semanas antes; última columna termina el domingo de la semana
  en curso; celdas posteriores a `hoy` son `future`; hoy marcado; cambio de año y 29 de
  febrero dentro del periodo.
- **Etiquetas y vacío**: etiquetas de mes en minúscula, sin duplicados, ancladas a la
  columna del día 1 y con mes parcial inicial en columna 0; `hasAnyValidSession` falso
  sin sesiones, solo inválidas, solo futuras o fuera de periodo; verdadero en los
  bordes del periodo y con sesión hoy.
- **Independencia y rendimiento básico**: sesiones corruptas no afectan a `resolveGoal`;
  objetivo inválido no altera el resumen de sesiones; muchas sesiones en un mismo día
  suman correctamente.

### 7.2 Verificación manual con Chrome DevTools

- Abrir `index.html` con `file://`, consola limpia y datos aislados; comprobar que las
  funcionalidades existentes (registrar, eliminar, racha, mejor racha, 7 días, semana,
  mes, lista) siguen igual.
- Probar datos reales de ejemplo, mapa vacío, sesiones solo inválidas, un día en cada
  nivel, todos los días en el mismo nivel y objetivo 1/1440.
- Probar objetivo inválido, guardado, recarga, fallo de escritura/lectura simulando
  `localStorage` y corrupción de una clave sin afectar a la otra.
- Ratón, teclado (Tab único, flechas en bordes, Inicio/Fin, foco que desplaza el
  scroll), táctil (toque, mover, misma celda, fuera, `Escape`, arrastre que no abre) y
  conservación de foco/tooltip/scroll al registrar, eliminar y cambiar objetivo.
- Anchos 320 px, 375 px, 421 px y escritorio: scroll interno, arranque a la derecha,
  etiquetas sticky, meses sin solaparse/recortarse y página sin desbordamiento.
- Zoom al 200 % y modo de contraste forzado: niveles distinguibles por texto y
  contornos de hoy/foco visibles.
- Comprobar `node --test` en verde y actualizar `MEMORY.md`.
