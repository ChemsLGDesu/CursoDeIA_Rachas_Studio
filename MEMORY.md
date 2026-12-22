# MEMORY.md — Diario de Estudio
Memoria del proyecto entre sesiones. Máximo ~50 líneas: resume o elimina lo que ya no aporte.

## Estado actual
- v1.5 completa y verificada: sesiones, racha, mejor racha, tira de 7 días, semana, mes, vista principal de 5 sesiones, historial con años y 12 meses, objetivo diario y mapa de calor de 52 semanas.
- Spec 001 (`logic.js`): 19 tests en verde; mapa de calor, objetivo, racha, semana, mes.
- Spec 002 (`logic.js`, `index.html`, `styles.css`, `app.js`): historial de sesiones con vista principal de 5 sesiones, botón “Ver todas las sesiones”, historial agrupado por años y meses (Ene–Dic), grupo “Sesiones sin fecha válida”, tests en verde, borrado por `storedIndex`, estado del historial solo en memoria.

## Decisiones (y por qué)
- Sin backend ni dependencias: debe abrirse con doble clic (`file://`).
- Mejor racha al vuelo (no se guarda): máximo de días consecutivos hasta hoy, incluye la racha actual y excluye futuras. Borrado por posición (`storedIndex`), no por contenido.
- Fechas siempre locales, nunca UTC: `new Date(año, mes-1, día)`, nunca `toISOString()` ni `new Date("AAAA-MM-DD")`.
- Semana lunes–domingo y mes natural locales, hasta hoy, al vuelo; sin guardar semana/mes en localStorage.
- Datos corruptos ignorados sin romper la app: `isSessionRecord` filtra; `buildSessionViews` tolera entradas no válidas.
- Lógica pura compartida: funciones reciben `"hoy"` como parámetro, sin DOM ni localStorage.

## Aprendizajes y errores a evitar
- `AGENTS.md` tenía clave/formato de datos erróneos; corregido a `diarioDeEstudio.sesiones`, sin migrar datos.
- No usar `creadoEn` para ordenar/borrar: el orden real lo impone `storedIndex`; `creadoEn` solo desempata.
- No tocar datos guardados en localStorage a menos que sea por la función `guardarSesiones()`.
- Verificar siempre en contexto aislado (file://, consola limpia, `node --test`).
- Fechas locales: revisar que no haya `toISOString()` ni `new Date("AAAA-MM-DD")` por accidente.
- Al repintar, reconsultar celdas por fecha: las referencias antiguas quedan desconectadas.

## Próximos pasos
- Verificación manual: datos vacíos/inválidos, muchas sesiones, bordes, objetivo, teclado/ratón/táctil, 280–1280 px, zoom 200 % y `forced-colors`; consola limpia y `node --test` 46/46 (19 specs 001 + 27 specs 002).