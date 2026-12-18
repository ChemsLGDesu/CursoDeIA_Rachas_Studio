# Especificación — Mapa de calor de constancia

## 1. Contexto y objetivo

El Diario de Estudio registra sesiones con fecha, tema y minutos, y ya muestra la racha actual, la mejor racha, los últimos 7 días, los minutos de la semana y los días estudiados del mes. Esas vistas responden a “¿cuánto llevo seguido?” y “¿cómo voy esta semana o este mes?”, pero no permiten ver de un vistazo cómo se distribuye el esfuerzo a lo largo de las 52 semanas que muestra el mapa.

Esta funcionalidad añade un mapa de calor de 52 columnas de semanas naturales (lunes a domingo) —las 51 semanas completas anteriores más la semana en curso hasta su domingo—, inspirado en el gráfico de contribuciones de GitHub. Cada día muestra un color cuya intensidad depende de los minutos estudiados ese día en relación con un objetivo diario configurable. El objetivo es que la persona vea su constancia, detecte huecos y entienda si sus días de estudio se acercan o superan su objetivo, sin tener que sumar sesiones a mano.

El mapa es informativo: no sustituye la racha ni los totales existentes y no permite editar sesiones.

## 2. Usuarios

- **Persona que estudia y registra sesiones**: consulta su historial y ajusta su objetivo diario.
- **Persona que revisa el diario en el móvil**: necesita una lectura rápida y un desplazamiento cómodo.
- **Persona que usa teclado o lector de pantalla**: necesita acceder a la misma información sin depender del color.

No hay usuarios administradores, cuentas ni datos compartidos.

## 3. Historias de usuario

- Como persona que estudia, quiero ver de un vistazo los días que he estudiado en las 52 semanas naturales que muestra el mapa para identificar mi constancia y mis huecos.
- Como persona que estudia, quiero que la intensidad del color refleje los minutos de cada día respecto a mi objetivo diario para saber si cumplí.
- Como persona que estudia, quiero poder cambiar mi objetivo diario para que el mapa se adapte a mi ritmo.
- Como persona que estudia, quiero consultar la fecha, los minutos y el porcentaje de un día concreto para entender por qué tiene ese color.
- Como persona que usa el móvil, quiero deslizar el mapa y ver primero la semana en curso para consultar lo más reciente.
- Como persona que usa teclado o lector de pantalla, quiero recibir la información de cada día en texto para no depender del color.

## 4. Requisitos funcionales

### RF-1 — Periodo y estructura del mapa

El mapa se **renderiza siempre con 52 columnas de semanas naturales** (lunes a domingo): las 51 semanas completas anteriores a la semana en curso más la semana en curso, que termina el domingo. La primera columna empieza el lunes de la semana situada 51 semanas antes de la semana en curso; la última columna abarca de lunes a domingo de la semana en curso, aunque sus días posteriores a `hoy` todavía no hayan llegado. Se muestran 7 filas (días de la semana) por 52 columnas (semanas).

El documento distingue dos conceptos: **renderizado** (las 52 columnas que siempre existen en el documento) y **visible en pantalla** (la parte que cabe en el viewport, desarrollada en RF-9). El periodo nunca se describe como “364 días móviles” ni como “últimas 52 semanas”.

**Criterios de aceptación**

- El sistema deberá renderizar exactamente 52 columnas de semanas naturales, de lunes a domingo, terminando en la semana en curso.
- El sistema deberá incluir el día de `hoy` en el mapa.
- Si un día del periodo es posterior a `hoy`, entonces el sistema deberá renderizarlo como celda no disponible y no deberá contarlo como día estudiado.
- El sistema deberá recalcular el periodo únicamente cuando reciba un nuevo `hoy`: al cargar la página o al registrar o eliminar una sesión.
- Cuando la persona cambie el objetivo, el sistema no deberá recalcular `hoy` ni el periodo; solo deberá recalcular los niveles de color.
- Si una sesión tiene una fecha fuera del periodo, entonces no deberá renderizarse en el mapa.

### RF-2 — Minutos estudiados por día

El color de cada día se calcula con la suma de los **minutos válidos** de las sesiones registradas en esa fecha local. Varias sesiones del mismo día se suman.

Una sesión aporta minutos solo si su fecha y sus minutos son válidos:

- **Minutos válidos**: `typeof minutos === "number"`, `Number.isFinite(minutos)` y `minutos > 0`. Se descartan cadenas como `"45"`, `null`, `undefined`, `NaN`, `Infinity`, `0` y negativos.
- **Fecha válida**: cadena `"AAAA-MM-DD"` que corresponda a una fecha calendario local real, sin hora y sin barras. Se descartan formatos como `"2026-12-17T10:00"`, `"17/12/2026"` y fechas imposibles como `"2026-02-30"`.
- Las fechas posteriores a `hoy` se ignoran, incluso si el reloj del sistema se atrasa.

Un día puede quedar en dos estados distintos: **sin sesión** (no hay registros en esa fecha) o **sin minutos válidos** (hay registros, pero todos se descartan o suman cero). Ambos se consideran no estudiados, pero el texto que se muestra es distinto (RF-6).

**Criterios de aceptación**

- Cuando existan varias sesiones válidas en la misma fecha, el sistema deberá sumar sus minutos.
- Si una sesión tiene minutos que no cumplen la definición de minutos válidos, entonces el sistema deberá descartar solo esa sesión y no deberá contribuir al total del día.
- Si una sesión tiene una fecha que no cumple la definición de fecha válida, entonces el sistema deberá descartar solo esa sesión.
- El sistema deberá asignar cada sesión al día correspondiente a la fecha local de la persona, sin desplazamientos por zona horaria.
- Si una sesión tiene una fecha posterior a `hoy`, entonces el sistema deberá descartarla.
- Si un día no tiene sesiones, entonces el sistema deberá considerarlo no estudiado y su texto será “sin sesión” (RF-6).
- Si un día tiene sesiones pero su suma de minutos válidos es cero, entonces el sistema deberá considerarlo no estudiado y su texto será “sin minutos válidos (0 min)” (RF-6).

### RF-3 — Niveles de intensidad

La clasificación se calcula con el **porcentaje exacto, sin redondear**: `porcentaje = total * 100 / objetivo`.

| Nivel | Porcentaje exacto del objetivo | Vocabulario fijo |
|---|---|---|
| 0 | 0 % (sin minutos válidos) | Nivel 0 (sin estudio) |
| 1 | > 0 % y < 25 % | Nivel 1 (muy bajo) |
| 2 | ≥ 25 % y < 50 % (25 %–49,99… %) | Nivel 2 (bajo) |
| 3 | ≥ 50 % y < 75 % | Nivel 3 (medio) |
| 4 | ≥ 75 % y < 100 % | Nivel 4 (medio-alto) |
| 5 | ≥ 100 % y < 150 % | Nivel 5 (objetivo cumplido) |
| 6 | ≥ 150 % | Nivel 6 (superado 150 % o más) |

Los límites son exactos: 25 % entra en el nivel 2, 50 % en el 3, 75 % en el 4, 100 % en el 5 y 150 % en el 6. No hay hueco entre el nivel 0 y el 1: cualquier porcentaje positivo menor que 25 % es nivel 1.

**Criterios de aceptación**

- Si el total de minutos válidos del día es cero, entonces el sistema deberá aplicar el nivel 0.
- Si el porcentaje exacto es mayor que 0 y menor que 25, entonces el sistema deberá aplicar el nivel 1.
- Si el porcentaje exacto es mayor o igual que 25 y menor que 50, entonces el sistema deberá aplicar el nivel 2.
- Si el porcentaje exacto es mayor o igual que 50 y menor que 75, entonces el sistema deberá aplicar el nivel 3.
- Si el porcentaje exacto es mayor o igual que 75 y menor que 100, entonces el sistema deberá aplicar el nivel 4.
- Si el porcentaje exacto es mayor o igual que 100 y menor que 150, entonces el sistema deberá aplicar el nivel 5.
- Si el porcentaje exacto es mayor o igual que 150, entonces el sistema deberá aplicar el nivel 6.
- El sistema deberá clasificar con el porcentaje exacto sin redondear; el redondeo solo se aplica al porcentaje visible (RF-6).
- Cuando cambie el objetivo o cambien las sesiones, el sistema deberá recalcular todos los días del mapa.

### RF-4 — Objetivo diario configurable

El objetivo diario empieza en **60 minutos** y puede cambiarse. Se admiten números enteros entre 1 y 1440 minutos. El objetivo actual se aplica a todo el mapa, incluidos los días pasados; no se guarda un historial de objetivos. El objetivo se conserva entre visitas en el mismo navegador.

La persona lo cambia con un **campo numérico y un botón “Guardar objetivo”**; el campo también acepta `Enter`. No se guarda al perder el foco. El objetivo guardado es un dato independiente de las sesiones: un fallo leyendo o validando las sesiones nunca lo altera ni lo reinicia, y un fallo con el objetivo nunca altera las sesiones.

**Criterios de aceptación**

- Si no existe un objetivo guardado, entonces el sistema deberá usar 60 minutos.
- Si el objetivo guardado no es un número entero válido entre 1 y 1440, o no se puede leer, entonces el sistema deberá usar 60 minutos **solo en memoria** para mostrar el mapa, deberá avisar a la persona y no deberá sobrescribir ni borrar el valor guardado.
- Cuando la persona pulse “Guardar objetivo” o `Enter` con un valor válido, el sistema deberá aplicarlo a todos los días del mapa y conservarlo para futuras visitas.
- El sistema no deberá guardar el objetivo al perder el foco del campo.
- Si la persona introduce un valor vacío, no numérico, decimal, menor que 1 o mayor que 1440, entonces el sistema deberá rechazarlo, mantener el objetivo anterior y mostrar un mensaje de error comprensible.
- El sistema deberá mostrar el objetivo actual de forma visible junto al mapa.
- Cuando el objetivo cambie, el sistema deberá recalcular todos los días del mapa sin recargar la página, sin recalcular `hoy` ni el periodo.
- Si no se puede conservar el objetivo entre visitas, entonces el sistema deberá mantenerlo durante la visita actual y avisar de que no se ha guardado.
- El sistema no deberá borrar el objetivo guardado ante un fallo al leer o validar las sesiones.

### RF-5 — Actualización al registrar o eliminar sesiones

El mapa debe reflejar los cambios del diario sin recargar la página. Es una vista de solo lectura: no alimenta ningún otro total de la aplicación.

**Criterios de aceptación**

- Cuando la persona registre una sesión, el sistema deberá actualizar el total del día y su nivel de color sin recargar.
- Cuando la persona elimine una sesión, el sistema deberá actualizar el total del día y su nivel de color sin recargar.
- Si al eliminar una sesión un día se queda sin minutos válidos, entonces el sistema deberá mostrarlo como celda vacía.
- El sistema deberá mantener el periodo y el objetivo visibles después de actualizar el mapa.
- El sistema no deberá usar el mapa para calcular la racha, la mejor racha, la tira de 7 días, los minutos semanales ni los días del mes; esos totales se siguen calculando desde las sesiones.

### RF-6 — Consulta de un día

Cada celda debe permitir conocer su información sin depender únicamente del color.

**Criterios de aceptación**

- Cuando el puntero se sitúe sobre una celda, el sistema deberá mostrar la fecha completa, los minutos estudiados, el porcentaje del objetivo redondeado a entero con `Math.round` (sin tope en 100 %; por ejemplo, `248 %`) y el nivel con su vocabulario fijo.
- Si la celda tiene minutos válidos pero el porcentaje redondeado es 0, entonces el sistema deberá mostrar `"<1 %"` en lugar de `0 %`.
- Cuando una celda reciba foco mediante teclado, el sistema deberá mostrar la misma información.
- Cuando la persona toque una celda en una pantalla táctil, el sistema deberá abrir el tooltip fijo en esa celda o moverlo a ella; tocar la misma celda, tocar fuera del mapa o pulsar `Escape` deberá cerrarlo; un gesto de arrastre o desplazamiento horizontal no deberá abrirlo.
- Si el día no tiene registros en esa fecha, entonces el sistema deberá indicar “sin sesión”.
- Si el día tiene registros pero todos sus minutos son inválidos o suman cero, entonces el sistema deberá indicar “sin minutos válidos (0 min)”.
- Si el día es posterior a hoy, entonces el sistema deberá indicar que no está disponible.
- Cada celda deberá tener un nombre accesible que incluya la fecha, los minutos o el estado (“sin sesión” o “sin minutos válidos (0 min)”), el porcentaje redondeado y el nivel con su vocabulario fijo (por ejemplo, “Nivel 5 (objetivo cumplido)”).
- El mapa deberá tener una sola parada de tabulación; al moverse entre celdas con las flechas, se deberá anunciar su información.
- Las flechas deberán detenerse en los bordes del mapa sin dar la vuelta; `Inicio` y `Fin` deberán llevar a la primera y a la última celda de la fila.
- Cuando el foco se mueva a una celda fuera de la parte visible, el sistema deberá desplazar el contenedor horizontal para mantenerla visible.
- Si cambia el objetivo o se registra o elimina una sesión con el tooltip abierto o una celda enfocada, entonces el sistema deberá conservar el foco y el tooltip en la misma fecha si sigue en el periodo, o cerrarlo si ya no está.
- El sistema deberá anunciar en una región `aria-live="polite"` el resultado o el error al guardar el objetivo.
- Con zoom al 200 % y en modo de contraste forzado, los niveles deberán seguir diferenciándose por texto (tooltip y nombre accesible) y el contorno de hoy y del foco deberán permanecer visibles.
- El color no deberá ser el único medio para transmitir la información.

### RF-7 — Etiquetas, leyenda y día actual

**Criterios de aceptación**

- El sistema deberá mostrar las iniciales de los días de la semana: L, M, X, J, V, S, D.
- El sistema deberá mostrar una etiqueta por cada mes que aparece en las 52 columnas, abreviada en español y en minúscula: ene, feb, mar, abr, may, jun, jul, ago, sep, oct, nov, dic. La minúscula es una excepción explícita al mes en mayúscula que usa la app actual, por el espacio disponible en columnas estrechas.
- Cada etiqueta de mes deberá anclarse a la columna que contiene el día 1 de ese mes.
- El sistema deberá evitar el solapamiento entre etiquetas y el recorte de la primera y la última etiqueta de mes.
- El sistema deberá mostrar una leyenda con exactamente 7 muestras en este orden: `Menos [0][1][2][3][4][5][6] Más`. La primera muestra es la celda vacía (nivel 0).
- El sistema deberá mostrar la leyenda aunque todos los días tengan el mismo nivel.
- El sistema deberá distinguir el día de hoy con un contorno visible, aunque no tenga sesión.
- El sistema deberá mostrar la fecha completa en español en la información de cada celda.

### RF-8 — Estado sin sesiones

**Criterios de aceptación**

- Si no hay ninguna sesión válida dentro de las 52 columnas del mapa, entonces el sistema deberá renderizar las 52 columnas y dejar vacíos únicamente los días hasta `hoy`; los días posteriores a `hoy` deberán seguir siendo celdas no disponibles.
- Si no hay sesiones en las 52 semanas del mapa, el sistema deberá mostrar el texto fijo “Aún no hay sesiones en este periodo de 52 semanas.”
- El sistema deberá mantener visibles las etiquetas, la leyenda y el objetivo aunque no haya sesiones.

### RF-9 — Comportamiento adaptable y móvil

El mapa debe ser legible en escritorio y en móvil. Se renderiza siempre con 52 columnas; “visible en pantalla” se refiere solo a la parte que cabe en el viewport. El desplazamiento horizontal ocurre dentro de la propia sección del mapa, nunca en toda la página.

**Criterios de aceptación**

- El sistema deberá usar celdas de al menos `11 px × 11 px` con una separación mínima de `2 px`.
- Cuando las 52 columnas más las etiquetas superen el ancho del contenedor, el sistema deberá activar desplazamiento horizontal interno (`overflow-x: auto`) dentro de la sección del mapa.
- Las etiquetas de los días (`L M X J V S D`) deberán quedar fijas a la izquierda (`sticky`); las etiquetas de meses deberán desplazarse con sus columnas.
- Cuando el mapa se abra en un móvil, el desplazamiento deberá arrancar en el extremo derecho, con la semana en curso visible.
- Cuando la persona cambie el objetivo, el sistema deberá conservar la posición del desplazamiento horizontal.
- Mientras se desplaza el mapa horizontalmente, el sistema no deberá desplazar horizontalmente el resto de la página.
- El sistema deberá mantener las etiquetas de días y meses legibles en todo momento.
- El sistema deberá verse correctamente en un ancho de 375 px y no deberá generar desbordamiento horizontal de la página.
- El sistema deberá aplicar el mismo comportamiento de desplazamiento en anchos menores de 320 px y desde 421 px hasta escritorio.

### RF-10 — Compatibilidad e independencia de los datos

**Criterios de aceptación**

- El sistema no deberá modificar las sesiones ya guardadas ni su formato.
- El sistema deberá conservar el objetivo de forma independiente de las sesiones: un fallo leyendo o validando las sesiones no deberá alterar, reiniciar ni borrar el objetivo guardado, y un fallo con el objetivo no deberá alterar las sesiones.
- Si una sesión no cumple las reglas de fecha o de minutos válidos, entonces el sistema deberá descartar solo esa sesión y seguir usando el resto.
- Si `localStorage` contiene JSON corrupto, un valor que no es un array o lanza una excepción al leer, entonces el sistema deberá tratarlo como una lista vacía, sin borrar ni sobrescribir datos.
- El sistema deberá seguir funcionando si no hay ningún objetivo guardado o si el objetivo guardado no es válido, usando 60 minutos en memoria y sin sobrescribirlo.

## 5. Requisitos no funcionales

- **Accesibilidad**: contraste suficiente en todos los niveles, foco visible, información disponible sin depender del color, nombres accesibles y navegación por teclado.
- **Adaptabilidad**: correcto funcionamiento desde menos de 320 px hasta escritorio, con referencia en 375 px y corte móvil en 420 px. Sin desbordamiento horizontal de la página.
- **Rendimiento**: el mapa debe actualizarse sin demoras perceptibles al cargar, registrar, eliminar o cambiar el objetivo.
- **Funcionamiento local**: la funcionalidad debe seguir disponible sin conexión y al abrir el diario directamente en el navegador, sin depender de servicios externos.
- **Integridad de datos**: ninguna sesión existente debe perderse o modificarse; el objetivo guardado nunca se borra ante fallos de lectura o validación, no existe historial de objetivos y, si falta o no es válido, se usa 60 minutos en memoria sin sobrescribirlo.
- **Mantenibilidad**: la lógica de cálculo debe ser determinista y verificable con pruebas automatizadas, sin dependencias externas.
- **Idioma**: todos los textos de interfaz y las fechas visibles deben estar en español.
- **Consistencia visual**: el mapa debe integrarse con la estética actual de cuaderno leyendo y reutilizando directamente las variables CSS, tipografías, bordes, radios y sombras ya definidos en `styles.css` (`--papel`, `--hoja`, `--tinta`, `--tinta-suave`, `--verde`, `--crema`, `--crema-suave`, `--mostaza`, `--mostaza-oscuro`, `--linea`, `--radio`, `--sombra-dura`, `--serif` y `--sans`). Debe usar el mismo tratamiento de tarjeta verde bosque que `.racha`, con su borde y sombra; la celda vacía será neutra y sutil sobre ese fondo y la rampa de 6 niveles usará la gama dorado/mostaza del acento actual, con contraste suficiente en todos los niveles y en modo `forced-colors`. Se mantiene el corte móvil en 420 px.
- **Privacidad**: no se deben enviar datos de estudio a ningún servicio externo.

## 5.1 — Separación de responsabilidades (frontera lógica pura vs. persistencia/UI)

La lógica de cálculo (periodo de 52 columnas, niveles, porcentajes, validación de sesiones y de objetivo) es pura, determinista, sin DOM ni `localStorage`, y recibe `(sesiones, objetivo, hoy)` como parámetros; no lee la fecha del sistema ni el almacenamiento por su cuenta.

Los fallos de almacenamiento (JSON corrupto, un valor que no es un array, excepción al leer o al escribir) pertenecen exclusivamente a la capa de persistencia y a la interfaz: se traducen a una lista vacía o a un aviso, sin alterar el resultado de la lógica pura ni los datos guardados.

La interfaz solo pinta el resultado de la lógica y traduce los fallos a mensajes; no calcula periodos, niveles ni porcentajes.

## 6. Casos límite

- No hay ninguna sesión válida en las 52 columnas del mapa: se renderizan las 52 columnas, los días hasta `hoy` quedan vacíos y los posteriores a `hoy`, no disponibles.
- Hay sesiones todos los días del periodo hasta `hoy`.
- Varias sesiones en la misma fecha con minutos que se suman.
- Minutos `0`, negativos, `NaN`, `Infinity`, `null`, `undefined` o cadena (`"45"`): se descarta solo esa sesión.
- Fecha ausente, con hora (`2026-12-17T10:00`), con barras (`17/12/2026`) o imposible (`2026-02-30`): se descarta solo esa sesión.
- Mezcla de sesiones válidas e inválidas en la misma fecha: solo suman las válidas.
- Sesión con fecha futura, aunque exista en los datos guardados; también si el reloj del sistema se atrasa.
- Sesión el primer día o el último día del periodo.
- Día con registros pero sin minutos válidos: texto “sin minutos válidos (0 min)”.
- Día con exactamente 25 %, 50 %, 75 %, 100 % o 150 % del objetivo, y día inmediatamente por debajo de cada frontera (24,99… %, 49,99… %, 74,99… %, 99,99… %, 149,99… %).
- Porcentaje con minutos válidos que redondea a 0 % (por ejemplo, 1 min con objetivo 1440): se muestra “<1 %” y el nivel es 1.
- Porcentaje de cuatro cifras (por ejemplo, 248 %): se muestra sin tope en 100 %.
- Muchas sesiones en un mismo día: se suman todas y el rendimiento no se degrada de forma perceptible.
- Todos los días del mapa en el mismo nivel: la leyenda de 7 muestras se muestra igualmente.
- Objetivo de 1 minuto y objetivo de 1440 minutos.
- Objetivo vacío, decimal, negativo, cero o mayor que 1440.
- Cambio de objetivo con el mapa renderizado: se recalculan todos los días del mapa, sin cambiar `hoy` ni el periodo.
- Hoy es lunes o domingo: la semana en curso puede tener días futuros que deben mostrarse como no disponibles.
- El periodo cruza un cambio de año.
- El periodo incluye el 29 de febrero de un año bisiesto.
- Cambio de hora de marzo u octubre: las fechas deben seguir siendo locales y no desplazarse, también con una sesión a las 23:30.
- Sesión registrada a las 00:30: debe contar para ese día local.
- La página queda abierta al cambiar de día o de semana: el mapa se actualiza al recargar o al registrar/eliminar una sesión; no se exige un temporizador automático.
- El objetivo guardado es inválido, corrupto o no se puede leer: se usan 60 minutos en memoria, no se sobrescribe y se avisa.
- No se puede conservar el objetivo entre visitas: se mantiene durante la visita y se avisa.
- Fallo leyendo o validando las sesiones con un objetivo válido guardado: el objetivo no cambia.
- `localStorage` con JSON corrupto, con un valor que no es un array, con acceso bloqueado o que lanza excepción al leer: lista vacía, sin borrar ni sobrescribir.
- El ancho de pantalla es menor de 320 px, 375 px, 421 px o muy amplio.
- El mapa no tiene sesiones pero sí un objetivo configurado.

## 7. Fuera de alcance

- Editar o eliminar sesiones desde el mapa.
- Ver los temas o el detalle de las sesiones al pulsar un día.
- Seleccionar otros periodos, años, zoom o filtros.
- Objetivos semanales, mensuales o distintos por día de la semana.
- Historial de objetivos o comparación entre periodos.
- Exportar o compartir el mapa como imagen.
- Notificaciones, recordatorios o avisos automáticos.
- Modo oscuro, temas alternativos o animaciones.
- Sincronización en la nube, cuentas o datos compartidos.
- Cambiar el formato de las sesiones guardadas.
- Actualización automática a medianoche sin recargar.
- Sincronización entre varias pestañas abiertas: los cambios de objetivo o de sesiones en una pestaña no se reflejan en las demás hasta recargar.
- Sustituir la racha, la mejor racha, la tira de 7 días, los minutos semanales o los días del mes; el mapa es una vista adicional.

## 8. Criterios de finalización

- Todos los requisitos funcionales y no funcionales de esta spec están implementados y verificados.
- Las funcionalidades existentes siguen funcionando: registrar sesiones, racha actual, mejor racha, tira de 7 días, minutos de la semana, días del mes, lista y borrado.
- El mapa renderiza 52 columnas, aplica correctamente los niveles 0 a 6, permite configurar y conservar el objetivo y se actualiza al registrar o eliminar sesiones.
- La información de cada día es accesible con ratón, teclado y pantalla táctil, y no depende solo del color.
- La leyenda, las etiquetas de meses y días, el día actual y el estado vacío están presentes.
- En móvil de 375 px el mapa se desplaza dentro de su sección y la página no presenta desbordamiento horizontal.
- No hay errores ni advertencias en la consola del navegador.
- Las pruebas automatizadas de la lógica de cálculo pasan con `node --test` y no queda ninguna en rojo. Deben cubrir, como mínimo:
  - validación del objetivo: válido, vacío, no numérico, decimal, `0`, negativo, mayor que 1440 y corrupto;
  - validación y suma de sesiones y fechas: minutos válidos, fecha inválida, fecha futura y mezcla de válidas e inválidas;
  - fronteras exactas: `0`, `<1 %`, `24 %`, `25 %`, `49 %`, `50 %`, `74 %`, `75 %`, `99 %`, `100 %`, `149 %`, `150 %` y `248 %`;
  - periodo de 52 columnas con `hoy` en lunes y en domingo;
  - cambio de año y 29 de febrero de un año bisiesto;
  - cambio de hora con sesiones a las 00:30 y a las 23:30;
  - reloj atrasado con fechas futuras;
  - independencia entre objetivo y sesiones corruptas.
- Se ha comprobado que las sesiones existentes no se modifican y que, si el objetivo falta o es inválido, se usan 60 minutos en memoria sin sobrescribir el valor guardado.
- No queda ninguna duda abierta antes de implementar.

## 9. Dudas abiertas

Ninguna. La ubicación queda fijada entre la tarjeta de racha y el formulario “Nueva sesión”, antes de la hoja que contiene el formulario y la lista de sesiones.
