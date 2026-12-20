# Tareas — Mapa de calor de constancia

Orden estricto de dependencia. **Puerta obligatoria:** no empezar la fase de interfaz
hasta que T1–T7 estén completas y `node --test` esté en verde. Cada tarea debe durar
como máximo 20–30 minutos.

## Fase 1 — Lógica pura y pruebas (puerta)

- [x] **T1. Crear `logic.js` y las utilidades de fecha local.** — RF-1, RF-7.
  Hecho cuando: `node -e "require('./logic.js')"` carga el archivo sin tocar DOM ni `localStorage`; exporta `toLocalDateText`, `isValidDateText`, `addDays`, `startOfWeek` y `weekdayIndex`; no aparece `toISOString()` ni `new Date("AAAA-MM-DD")`.

- [x] **T2. Implementar la validación y resolución del objetivo.** — RF-4, RF-10.
  Hecho cuando: `parseGoal` y `resolveGoal` están exportadas; aceptan 1, 60 y 1440; rechazan vacío, decimal, texto, 0, negativo, `>1440`, `NaN` e `Infinity`; un valor ausente o inválido resuelve a 60 sin escribir nada.

- [x] **T3. Implementar la validación y el resumen diario de sesiones.** — RF-2, RF-5, RF-10.
  Hecho cuando: `isValidMinutes` y `summarizeDays` están exportadas; suman varias sesiones válidas del mismo día, descartan solo las inválidas, ignoran fechas futuras y distinguen `hasRecords` de `totalMinutes`.

- [x] **T4. Implementar porcentajes, niveles y textos de porcentaje.** — RF-3, RF-6.
  Hecho cuando: `percentageOf`, `levelForPercentage`, `formatPercent` y `LEVEL_LABELS` están exportadas; las fronteras 0, 25, 50, 75, 100 y 150 % caen en el nivel correcto; 1 min con objetivo 1440 devuelve `"<1 %"` y 248 % no se recorta a 100 %.

- [x] **T5. Implementar `buildHeatMap` y las etiquetas de mes.** — RF-1, RF-3, RF-5, RF-7, RF-8, RF-9.
  Hecho cuando: `buildHeatMap` devuelve 52 columnas y 364 celdas, empieza en el lunes 51 semanas antes, termina el domingo de la semana en curso, marca las celdas futuras y calcula `hasAnyValidSession`; `buildMonthLabels` genera etiquetas en minúscula sin duplicados, con el mes parcial inicial en la columna 0.

- [x] **T6. Escribir las pruebas de fechas, objetivo, sesiones y niveles.** — RF-2, RF-3, RF-4, RF-10.
  Hecho cuando: existe `tests/study-logic.test.js` con casos de fechas válidas e inválidas, año bisiesto, 29 de febrero, cambio de año, objetivo válido/inválido, suma y descarte de sesiones, futuras, fronteras exactas y `<1 %`; `node --test tests/study-logic.test.js` termina en verde.

- [x] **T7. Completar las pruebas del mapa y ejecutar la puerta `node --test`.** — RF-1, RF-2, RF-3, RF-5, RF-7, RF-8, RF-9, RF-10.
  Hecho cuando: se prueban periodo con `hoy` lunes y domingo, 52 columnas, celdas futuras, etiquetas de mes, estado vacío, muchas sesiones por día, DST con 00:30 y 23:30, reloj atrasado e independencia objetivo/sesiones; `node --test` termina en verde, sin tests fallidos ni omitidos. **No avanzar a T8 hasta cumplir esto.**

## Fase 2 — Estructura HTML

- [x] **T8. Añadir la sección del mapa y cargar `logic.js`.** — RF-1, RF-4, RF-6, RF-7, RF-8, RF-9.
  Hecho cuando: `index.html` contiene `<section class="mapa-calor">` entre `.racha` y `.hoja`, con título, formulario de objetivo, región `aria-live`, estado vacío, contenedor de scroll, leyenda y tooltip; `logic.js` se carga antes de `app.js`; al abrir con `file://` no hay errores en consola.

## Fase 3 — Estilos

- [x] **T9. Estilar la tarjeta, la cuadrícula, las etiquetas y la leyenda.** — RF-3, RF-7, RF-8.
  Hecho cuando: el mapa usa la tarjeta verde bosque de `.racha` con las variables, tipografías, borde, radio y sombra de `styles.css`; se ven 7 filas y 52 columnas, etiquetas `L M X J V S D`, etiquetas de mes y las 7 muestras de leyenda; la celda vacía es neutra y sutil sobre el fondo verde.

- [x] **T10. Aplicar la rampa dorado/mostaza, hoy, foco y `forced-colors`.** — RF-3, RF-6, RF-7.
  Hecho cuando: los niveles 1–6 usan la gama `--mostaza`/`--mostaza-oscuro` con seis pasos distinguibles entre sí y respecto a la celda vacía; el texto del tooltip mantiene al menos 4.5:1 de contraste; hoy y el foco tienen contorno visible; en `forced-colors` se usan colores del sistema y los niveles se distinguen por texto/contorno, no solo por color.

- [x] **T11. Implementar scroll interno, etiquetas sticky y adaptación móvil.** — RF-7, RF-9.
  Hecho cuando: solo el contenedor del mapa tiene `overflow-x: auto`; las etiquetas de días quedan fijas a la izquierda y los meses se desplazan con sus columnas; las celdas miden al menos 12 px con separación de 2 px; en 320, 375, 421 px y escritorio no hay desbordamiento horizontal de la página.

- [x] **T12. Estilar el tooltip y los estados visuales.** — RF-6, RF-8.
  Hecho cuando: el tooltip se ve como parte del tema, no lo recorta el scroll, mantiene contraste y legibilidad al 200 % de zoom, y el texto de estado vacío se muestra con el estilo de la tarjeta sin romper la cuadrícula.

## Fase 4 — Aplicación e interacción

- [x] **T13. Pintar el mapa desde `buildHeatMap`.** — RF-1, RF-2, RF-3, RF-5, RF-7, RF-8.
  Hecho cuando: `app.js` renderiza 52 columnas, 364 celdas, etiquetas, leyenda y estado vacío; cada celda tiene `data-date`, `data-row`, `data-column`, `aria-label` completo y `tabindex`; el mapa se pinta al iniciar sin alterar racha, mejor racha, tira de 7 días, semana, mes ni lista.

- [x] **T14. Gestionar el objetivo diario y su persistencia independiente.** — RF-4, RF-10.
  Hecho cuando: se lee `diarioDeEstudio.objetivo` por separado con `try/catch`; falta → 60 sin aviso; inválido o ilegible → 60 en memoria, aviso y sin sobrescribir; el formulario guarda con botón o `Enter`, no al perder foco; valor inválido conserva el anterior; si falla la escritura se mantiene en memoria y se avisa; guardar un objetivo válido llama a `renderHeatMap({ refreshToday: false })` y actualiza niveles sin cambiar `hoy` ni el periodo.

- [x] **T15. Integrar actualizaciones, scroll inicial y conservación de estado.** — RF-1, RF-4, RF-5, RF-6, RF-9.
  Hecho cuando: registrar o eliminar una sesión repinta el mapa con `refreshToday: true`; al abrir con desbordamiento el scroll arranca a la derecha; al cambiar objetivo se conserva `scrollLeft`; al repintar se conservan foco y tooltip en la misma fecha si sigue en el periodo, o se cierran si ya no está.

- [x] **T16. Implementar ratón y teclado con roving tabindex.** — RF-6, RF-9.
  Hecho cuando: el mapa tiene una sola parada de Tab; flechas mueven semana/día y se detienen en los bordes sin dar la vuelta; `Inicio`/`Fin` van a la primera/última columna de la fila; el foco muestra el tooltip y desplaza solo el scroll interno para mantener la celda visible; el hover de ratón muestra la misma información.

- [x] **T17. Implementar la interacción táctil y el cierre del tooltip.** — RF-6.
  Hecho cuando: un toque sin arrastre abre o mueve el tooltip fijo a esa celda; tocar la misma celda, tocar fuera del mapa o pulsar `Escape` lo cierra; un arrastre o scroll horizontal no lo abre; el tooltip permanece tras cambiar objetivo o registrar/eliminar si la fecha sigue en el periodo.

## Fase 5 — Verificación manual y cierre

- [ ] **T18. Verificar datos, estados vacíos, niveles y regresión visual.** — RF-1, RF-2, RF-3, RF-5, RF-7, RF-8, RF-10.
  Hecho cuando: con datos aislados se comprueban mapa vacío, sesiones solo inválidas, un día en cada nivel, todos los días en el mismo nivel, muchas sesiones por día y sesiones en los bordes del periodo; las métricas existentes siguen mostrando los mismos valores y la consola está limpia.

- [ ] **T19. Verificar objetivo, recarga y tolerancia a fallos de almacenamiento.** — RF-4, RF-10.
  Hecho cuando: el objetivo válido sobrevive a recargar; un objetivo inválido usa 60 en memoria, avisa y no sobrescribe; un fallo de lectura/escritura se mantiene durante la visita con aviso; corromper sesiones no altera el objetivo y corromper el objetivo no altera las sesiones; el formato de las sesiones no cambia.

- [ ] **T20. Verificar accesibilidad, teclado, táctil y tooltip.** — RF-6, RF-9.
  Hecho cuando: Tab entra una sola vez al mapa; flechas, `Inicio`, `Fin`, foco y scroll funcionan; ratón, toque, misma celda, fuera y `Escape` se comportan según la spec; el tooltip y los nombres accesibles incluyen fecha, minutos/estado, porcentaje y nivel; la región `aria-live` anuncia resultado o error del objetivo.

- [ ] **T21. Verificar móvil, zoom 200 % y contraste forzado.** — RF-6, RF-7, RF-9.
  Hecho cuando: en 320, 375, 421 px y escritorio el scroll es interno, arranca a la derecha, las etiquetas de días quedan fijas, los meses no se solapan ni se recortan y la página no desborda; al 200 % y en `forced-colors` se distinguen niveles, hoy y foco.

- [ ] **T22. Ejecutar la puerta final y revisar la consola.** — RF-1 a RF-10.
  Hecho cuando: `node --test` está en verde; no hay errores ni advertencias en consola; se han repasado todos los criterios de finalización de la spec y no queda ninguna regresión en registrar, eliminar, racha, mejor racha, 7 días, semana, mes ni lista.

- [ ] **T23. Actualizar `MEMORY.md` y cerrar la funcionalidad.** — RF-1 a RF-10 (cierre documental).
  Hecho cuando: `MEMORY.md` resume el estado final, las decisiones importantes (lógica pura compartida, objetivo independiente, paleta de cuaderno y scroll interno) y los errores a evitar; no contiene datos sensibles y queda constancia de que la verificación está completa.
