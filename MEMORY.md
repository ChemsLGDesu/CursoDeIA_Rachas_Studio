# MEMORY.md — Diario de Estudio
Memoria del proyecto entre sesiones. Máximo ~50 líneas: resume o elimina lo que ya no
aporte.

## Estado actual
- v1.5 funcionando: registrar sesiones (fecha, tema, minutos), racha actual con estado
  de hoy, tira de los últimos 7 días, mejor racha histórica, total de minutos de esta
  semana, días estudiados del mes con frase motivadora, lista de sesiones con borrado,
  persistencia en localStorage (`diarioDeEstudio.sesiones`) y diseño tipo cuaderno.
- El campo de fecha tiene `max` = hoy y valida fechas futuras en JS.

## Decisiones (y por qué)
- Sin backend ni dependencias: cualquiera debe poder abrirlo con doble clic.
- Fecha editable en el formulario: permite registrar días pasados y ver la racha crecer.
- La mejor racha se calcula al vuelo desde las sesiones (no se guarda): máximo de días
  consecutivos con sesión hasta hoy, incluye la racha actual y excluye fechas futuras.
- Racha actual con 🔥 y mejor racha con 🏆, en dos columnas; la tira de 7 días ocupa todo
  el ancho debajo (círculo relleno = con sesión, aro = hoy).
- Eliminar sesión pide confirmación con `confirm`, usa `creadaEn` y borra solo la primera
  coincidencia; después se repintan lista, rachas y tira.
- El detalle de la racha distingue: hoy completado, racha viva pendiente de hoy y racha 0.
- Total semanal: semana natural lunes–domingo en hora local, sesiones hasta hoy, al vuelo
  (no se guarda). Franja a todo el ancho dentro de la tarjeta de racha, debajo de la tira
  de 7 días. Formato: "<60" en minutos (`45 min`), y desde 60 en horas y minutos
  (`2 h`, `2 h 15 min`). Sin sesiones muestra `0 min`. Se repinta en `mostrarRacha()`.
- Contador mensual: mes natural, días distintos con sesión hasta hoy. Franja debajo del
  total semanal con nombre del mes en mayúsculas (`DICIEMBRE`) y formato `12/31 días`
  (`1/31 día` en singular). Debajo, frase motivadora según días estudiados (tramos 0,
  1–4, 5–9, 10–14, 15–19, 20–24, 25–total−1 y mes completo; textos en `app.js`).
  Nombre del mes con `Intl` y total de días con `new Date(año, mes, 0)`. Se repinta en
  `mostrarRacha()`.
- Diseño tipo cuaderno de estudio: fondo de papel cuadriculado, racha en tarjeta verde
  tinta con sellos circulares para los números, mostaza como acento, casillas con ✓ para
  los 7 días y una sola hoja para formulario y sesiones. Serif del sistema para títulos y
  números; sans para la interfaz. Sin fuentes ni imágenes externas. Se quitaron los emojis.

## Aprendizajes y errores a evitar
- `AGENTS.md` documentaba una clave y un formato de datos distintos a los reales; se
  corrigió el documento para reflejar `diarioDeEstudio.sesiones`, no se migraron datos.
- El formulario es `novalidate`: el atributo `max` del input no bloquea el envío; hay que
  validar fechas futuras en JS y mantener `max` al día al iniciar, resetear y enviar.
- Al cambiar la tarjeta de racha, comprobar en móvil (320–420 px) que títulos, números y
  tira de 7 días caben sin desbordar.
- Las capturas headless con `--window-size` en Windows tienen ancho mínimo y recortan el
  móvil; para revisar 320–420 px usar CDP con `Emulation.setDeviceMetricsOverride`.

## Próximos pasos
- (vacío por ahora)
