// ------------------------------------------------------------------
// Diario de Estudio
// Guarda las sesiones en localStorage y calcula la racha actual.
// ------------------------------------------------------------------

const CLAVE_ALMACEN = "diarioDeEstudio.sesiones";

// Elementos de la página
const formulario = document.getElementById("form-sesion");
const campoFecha = document.getElementById("fecha");
const campoTema = document.getElementById("tema");
const campoMinutos = document.getElementById("minutos");
const mensajeError = document.getElementById("error-formulario");
const numeroRacha = document.getElementById("racha-numero");
const detalleRacha = document.getElementById("racha-detalle");
const numeroMejorRacha = document.getElementById("mejor-racha-numero");
const detalleMejorRacha = document.getElementById("mejor-racha-detalle");
const listaDias = document.getElementById("racha-dias");
const minutosSemana = document.getElementById("minutos-semana");
const diasMes = document.getElementById("dias-mes");
const nombreDiasMes = document.getElementById("dias-mes-nombre");
const fraseDiasMes = document.getElementById("dias-mes-frase");
const listaSesiones = document.getElementById("lista-sesiones");
const textoSinSesiones = document.getElementById("sin-sesiones");
const contenedorHistorial = document.getElementById("historial-sesiones");
const seccionSesiones = document.getElementById("seccion-sesiones");
const tituloSesiones = document.getElementById("sesiones-titulo");
const botonHistorial = document.getElementById("boton-historial");

// Elementos del mapa de calor
const mapSection = document.getElementById("mapa-calor");
const goalForm = document.getElementById("form-objetivo");
const goalInput = document.getElementById("objetivo");
const goalError = document.getElementById("error-objetivo");
const goalStatus = document.getElementById("estado-objetivo");
const goalValue = document.getElementById("objetivo-valor");
const emptyState = document.getElementById("mapa-vacio");
const mapScroll = document.getElementById("mapa-scroll");
const mapMonths = document.getElementById("mapa-meses");
const mapGrid = document.getElementById("mapa-cuadricula");
const mapTooltip = document.getElementById("mapa-tooltip");

// Array con todas las sesiones guardadas
let sesiones = cargarSesiones();

// Estado del historial: solo en memoria, empieza cerrado.
let historialAbierto = false;

// Estado del mapa de calor
const GOAL_STORAGE_KEY = "diarioDeEstudio.objetivo";
let currentGoal = StudyLogic.DEFAULT_GOAL_MINUTES;
let currentMap = null;
let activeMapDate = null;
let tooltipDate = null;
let tooltipSource = null;
let touchStart = null;
let restoringMap = false;

// ----- Fechas (siempre en hora local, nunca UTC) -----

// Convierte un objeto Date en texto "AAAA-MM-DD".
function fechaATexto(fecha) {
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, "0");
  const dia = String(fecha.getDate()).padStart(2, "0");
  return `${anio}-${mes}-${dia}`;
}

// Devuelve la fecha de hoy como "AAAA-MM-DD".
function fechaDeHoy() {
  return fechaATexto(new Date());
}

// Suma (o resta) días a una fecha "AAAA-MM-DD".
// Usamos las 12:00 para evitar problemas con los cambios de hora.
function sumarDias(fechaTexto, cantidad) {
  const [anio, mes, dia] = fechaTexto.split("-").map(Number);
  const fecha = new Date(anio, mes - 1, dia + cantidad, 12);
  return fechaATexto(fecha);
}

// Formatea una fecha "AAAA-MM-DD" en español, por ejemplo "15 dic 2026".
const formatoFecha = new Intl.DateTimeFormat("es-ES", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

function formatearFecha(fechaTexto) {
  const [anio, mes, dia] = fechaTexto.split("-").map(Number);
  return formatoFecha.format(new Date(anio, mes - 1, dia, 12));
}

// Convierte una fecha "AAAA-MM-DD" en un Date local (a las 12:00).
function textoAFecha(fechaTexto) {
  const [anio, mes, dia] = fechaTexto.split("-").map(Number);
  return new Date(anio, mes - 1, dia, 12);
}

// Inicial del día de la semana: L, M, X, J, V, S, D.
const formatoDiaSemana = new Intl.DateTimeFormat("es-ES", { weekday: "narrow" });

function formatearDiaSemana(fechaTexto) {
  return formatoDiaSemana.format(textoAFecha(fechaTexto)).toUpperCase();
}

// Nombre del mes: "diciembre" (luego ponemos la primera letra en mayúscula).
const formatoMes = new Intl.DateTimeFormat("es-ES", { month: "long" });

// Nombre completo del día para lectores de pantalla: "miércoles, 16 de diciembre".
const formatoDiaLargo = new Intl.DateTimeFormat("es-ES", {
  weekday: "long",
  day: "numeric",
  month: "long",
});

function formatearDiaLargo(fechaTexto) {
  return formatoDiaLargo.format(textoAFecha(fechaTexto));
}

// Fecha completa para el tooltip y los nombres accesibles:
// "miércoles, 16 de diciembre de 2026".
const formatoFechaCompleta = new Intl.DateTimeFormat("es-ES", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

function formatFullDate(fechaTexto) {
  return formatoFechaCompleta.format(textoAFecha(fechaTexto));
}

// ----- Guardado y lectura en localStorage -----

function cargarSesiones() {
  try {
    const datos = localStorage.getItem(CLAVE_ALMACEN);
    if (!datos) return [];

    const sesionesGuardadas = JSON.parse(datos);
    return Array.isArray(sesionesGuardadas) ? sesionesGuardadas : [];
  } catch (error) {
    return [];
  }
}

function guardarSesiones() {
  localStorage.setItem(CLAVE_ALMACEN, JSON.stringify(sesiones));
}

// Las sesiones sin fecha válida no cuentan para los cálculos de días.
function esSesionConFechaValida(sesion) {
  return StudyLogic.isSessionRecord(sesion) && StudyLogic.isValidDateText(sesion.fecha);
}

// ----- Racha -----

function calcularRacha() {
  // Un día cuenta si tiene al menos una sesión.
  const diasConSesion = new Set(
    sesiones
      .filter(esSesionConFechaValida)
      .map((sesion) => sesion.fecha)
  );

  let dia = fechaDeHoy();

  // Si hoy todavía no hay sesión, la racha sigue viva hasta que acabe el día.
  if (!diasConSesion.has(dia)) {
    dia = sumarDias(dia, -1);
  }

  // Contamos hacia atrás los días consecutivos con sesión.
  let racha = 0;
  while (diasConSesion.has(dia)) {
    racha += 1;
    dia = sumarDias(dia, -1);
  }

  return racha;
}

// La mejor racha es la racha más larga conseguida hasta hoy.
function calcularMejorRacha() {
  const hoy = fechaDeHoy();

  // Quitamos días repetidos (varias sesiones el mismo día) y fechas futuras.
  const dias = [
    ...new Set(
      sesiones
        .filter(esSesionConFechaValida)
        .map((sesion) => sesion.fecha)
    ),
  ]
    .filter((dia) => dia <= hoy)
    .sort();

  let mejor = 0;
  let racha = 0;
  let anterior = null;

  for (const dia of dias) {
    // Si el día va justo después del anterior, la racha continúa.
    if (anterior !== null && sumarDias(anterior, 1) === dia) {
      racha += 1;
    } else {
      racha = 1;
    }

    if (racha > mejor) {
      mejor = racha;
    }

    anterior = dia;
  }

  return mejor;
}

// ----- Minutos de esta semana (lunes a domingo) -----

// Devuelve el lunes de la semana a la que pertenece una fecha "AAAA-MM-DD".
function inicioDeSemana(fechaTexto) {
  const fecha = textoAFecha(fechaTexto);
  // getDay(): domingo = 0, lunes = 1... Para contar desde el lunes:
  const diasDesdeLunes = (fecha.getDay() + 6) % 7;
  return sumarDias(fechaTexto, -diasDesdeLunes);
}

function calcularMinutosSemana() {
  const hoy = fechaDeHoy();
  const lunes = inicioDeSemana(hoy);
  const domingo = sumarDias(lunes, 6);

  let total = 0;
  for (const sesion of sesiones) {
    if (!esSesionConFechaValida(sesion)) continue;
    // Solo sesiones de esta semana y hasta hoy (las futuras no cuentan).
    if (sesion.fecha < lunes || sesion.fecha > domingo || sesion.fecha > hoy) {
      continue;
    }
    const minutos = Number(sesion.minutos);
    if (Number.isFinite(minutos) && minutos > 0) {
      total += minutos;
    }
  }
  return total;
}

// Muestra "45 min", "2 h" o "2 h 15 min".
function formatearMinutos(minutos) {
  if (minutos < 60) return `${minutos} min`;
  const horas = Math.floor(minutos / 60);
  const resto = minutos % 60;
  return resto === 0 ? `${horas} h` : `${horas} h ${resto} min`;
}

function mostrarMinutosSemana() {
  minutosSemana.textContent = formatearMinutos(calcularMinutosSemana());
}

// ----- Días estudiados este mes -----

// Total de días del mes actual (28, 29, 30 o 31).
function diasDelMesActual() {
  const fecha = textoAFecha(fechaDeHoy());
  // El día 0 del mes siguiente es el último día del mes actual.
  return new Date(fecha.getFullYear(), fecha.getMonth() + 1, 0).getDate();
}

// Nombre del mes actual: "Diciembre".
function nombreMesActual() {
  const nombre = formatoMes.format(textoAFecha(fechaDeHoy()));
  return nombre.charAt(0).toUpperCase() + nombre.slice(1);
}

// Días distintos con al menos una sesión en el mes actual, hasta hoy.
function calcularDiasDelMes() {
  const hoy = fechaDeHoy();
  const mesActual = hoy.slice(0, 7); // "AAAA-MM"
  const dias = new Set();

  for (const sesion of sesiones) {
    if (!esSesionConFechaValida(sesion)) continue;
    // Solo el mes actual y hasta hoy (las fechas futuras no cuentan).
    if (sesion.fecha <= hoy && sesion.fecha.slice(0, 7) === mesActual) {
      dias.add(sesion.fecha);
    }
  }

  return dias.size;
}

function fraseDelMes(diasEstudiados, totalDias) {
  if (diasEstudiados === 0) {
    return "Aún no sumas días este mes. Con empezar hoy, aunque sea poco, ya rompes la inercia.";
  }
  if (diasEstudiados >= totalDias) {
    return "Mes completo. No todos los días fueron fáciles, pero cumpliste igual. Eso vale.";
  }
  if (diasEstudiados <= 4) {
    return "Ya pasaste lo más difícil: empezar. Ahora no busques perfección, solo volver mañana.";
  }
  if (diasEstudiados <= 9) {
    return "Ya no es impulso de un día. Estás sosteniendo el hábito incluso cuando cuesta.";
  }
  if (diasEstudiados <= 14) {
    return "No es suerte ni ganas pasajeras. Tu esfuerzo ya se refleja en hechos, no en planes.";
  }
  if (diasEstudiados <= 19) {
    return "Más de medio mes cumpliendo. Cada sesión que sumaste te separa de donde empezaste.";
  }
  if (diasEstudiados <= 24) {
    return "A estas alturas ya no dependes de la motivación. Esto es constancia real.";
  }
  return "Casi cierras el mes completo. Lo duro ya lo hiciste; sigue firme hasta el final.";
}

function mostrarDiasDelMes() {
  const totalDias = diasDelMesActual();
  const diasEstudiados = calcularDiasDelMes();
  const textoDia = diasEstudiados === 1 ? "día" : "días";

  nombreDiasMes.textContent = nombreMesActual();
  diasMes.textContent = `${diasEstudiados}/${totalDias} ${textoDia}`;
  fraseDiasMes.textContent = fraseDelMes(diasEstudiados, totalDias);
}

function mostrarRacha() {
  const racha = calcularRacha();
  const hoy = fechaDeHoy();
  const hoyCompletado = sesiones.some(
    (sesion) => esSesionConFechaValida(sesion) && sesion.fecha === hoy
  );

  numeroRacha.textContent = racha;

  if (racha === 0) {
    detalleRacha.textContent = "Registra una sesión para empezar";
  } else if (hoyCompletado) {
    const textoDias = racha === 1 ? "día seguido" : "días seguidos";
    detalleRacha.textContent = `Hoy completado. ${racha} ${textoDias}`;
  } else {
    detalleRacha.textContent = "Estudia hoy para mantener tu racha";
  }

  const mejorRacha = calcularMejorRacha();
  numeroMejorRacha.textContent = mejorRacha;

  if (mejorRacha === 0) {
    detalleMejorRacha.textContent = "Aún sin sesiones";
  } else if (mejorRacha === 1) {
    detalleMejorRacha.textContent = "día seguido";
  } else {
    detalleMejorRacha.textContent = "días seguidos";
  }

  mostrarDias();
  mostrarMinutosSemana();
  mostrarDiasDelMes();
  renderHeatMap({ refreshToday: true });
}

// Pintamos la tira de los últimos 7 días, del más antiguo a hoy.
function mostrarDias() {
  const hoy = fechaDeHoy();
  const diasConSesion = new Set(
    sesiones
      .filter(esSesionConFechaValida)
      .map((sesion) => sesion.fecha)
  );

  listaDias.innerHTML = "";

  for (let atras = 6; atras >= 0; atras -= 1) {
    const dia = sumarDias(hoy, -atras);
    const tieneSesion = diasConSesion.has(dia);
    const esHoy = dia === hoy;

    const elemento = document.createElement("li");
    elemento.className = "racha-dia";
    if (tieneSesion) elemento.classList.add("con-sesion");
    if (esHoy) elemento.classList.add("hoy");

    const nombre = document.createElement("span");
    nombre.className = "racha-dia-nombre";
    nombre.setAttribute("aria-hidden", "true");
    nombre.textContent = esHoy ? "Hoy" : formatearDiaSemana(dia);

    const marca = document.createElement("span");
    marca.className = "racha-dia-marca";
    marca.setAttribute("aria-hidden", "true");

    const prefijo = esHoy ? "Hoy, " : "";
    elemento.setAttribute(
      "aria-label",
      `${prefijo}${formatearDiaLargo(dia)}: ${tieneSesion ? "con sesión" : "sin sesión"}`
    );

    elemento.append(nombre, marca);
    listaDias.append(elemento);
  }
}

// ----- Lista de sesiones e historial -----

const ICONO_ELIMINAR = `
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none"
       stroke="currentColor" stroke-width="2" stroke-linecap="round"
       stroke-linejoin="round" aria-hidden="true">
    <path d="M3 6h18"></path>
    <path d="M8 6V4h8v2"></path>
    <path d="M19 6l-1 14H6L5 6"></path>
    <path d="M10 11v6"></path>
    <path d="M14 11v6"></path>
  </svg>
`;

function crearFilaSesion(entry, grupo) {
  const elemento = document.createElement("li");
  elemento.className = "sesion";

  const info = document.createElement("div");
  info.className = "sesion-info";

  const tema = document.createElement("p");
  tema.className = "sesion-tema";
  tema.textContent = entry.themeText;

  const fechaFormateada = entry.hasValidDate ? formatearFecha(entry.dateText) : null;

  const fecha = document.createElement("p");
  fecha.className = "sesion-fecha";
  fecha.textContent = entry.hasValidDate
    ? fechaFormateada
    : StudyLogic.SESSION_TEXTS.noDate;

  const minutos = document.createElement("span");
  minutos.className = "sesion-minutos";
  minutos.textContent = entry.minutesText;

  const botonEliminar = document.createElement("button");
  botonEliminar.type = "button";
  botonEliminar.className = "sesion-eliminar";
  botonEliminar.title = "Eliminar sesión";
  botonEliminar.dataset.indice = String(entry.storedIndex);
  botonEliminar.dataset.grupo = grupo;
  botonEliminar.setAttribute(
    "aria-label",
    StudyLogic.buildDeleteAriaLabel(entry, fechaFormateada)
  );
  botonEliminar.innerHTML = ICONO_ELIMINAR;
  botonEliminar.addEventListener("click", () =>
    eliminarSesion(entry.storedIndex, botonEliminar, entry.session.creadaEn)
  );

  const acciones = document.createElement("div");
  acciones.className = "sesion-acciones";

  info.append(tema, fecha);
  acciones.append(minutos, botonEliminar);
  elemento.append(info, acciones);
  return elemento;
}

function pintarHistorial(history) {
  contenedorHistorial.innerHTML = "";

  for (const year of history.years) {
    const grupoAnio = document.createElement("div");
    grupoAnio.className = "historial-anio";
    grupoAnio.setAttribute("role", "group");
    grupoAnio.setAttribute("aria-labelledby", year.headingId);

    const tituloAnio = document.createElement("h3");
    tituloAnio.id = year.headingId;
    tituloAnio.tabIndex = -1;
    tituloAnio.textContent = year.headerText;
    grupoAnio.append(tituloAnio);

    for (const month of year.months) {
      const bloqueMes = document.createElement("div");
      bloqueMes.className = "historial-mes";

      const tituloMes = document.createElement("h4");
      tituloMes.id = month.headingId;
      tituloMes.tabIndex = -1;
      tituloMes.textContent = month.headerText;
      bloqueMes.append(tituloMes);

      if (month.isEmpty) {
        const aviso = document.createElement("p");
        aviso.className = "historial-mes-vacio";
        aviso.textContent = StudyLogic.SESSION_TEXTS.emptyMonth;
        bloqueMes.append(aviso);
      } else {
        const lista = document.createElement("ul");
        lista.className = "lista-sesiones historial-lista";
        lista.setAttribute("aria-labelledby", month.headingId);

        for (const entry of month.sessions) {
          lista.append(crearFilaSesion(entry, `mes:${month.key}`));
        }
        bloqueMes.append(lista);
      }

      grupoAnio.append(bloqueMes);
    }

    contenedorHistorial.append(grupoAnio);
  }

  if (history.invalid) {
    const grupoInvalido = document.createElement("div");
    grupoInvalido.className = "historial-anio historial-sin-fecha";
    grupoInvalido.setAttribute("role", "group");
    grupoInvalido.setAttribute("aria-labelledby", history.invalid.headingId);

    const tituloInvalido = document.createElement("h3");
    tituloInvalido.id = history.invalid.headingId;
    tituloInvalido.tabIndex = -1;
    tituloInvalido.textContent = history.invalid.headerText;

    const listaInvalida = document.createElement("ul");
    listaInvalida.className = "lista-sesiones historial-lista";
    listaInvalida.setAttribute("aria-labelledby", history.invalid.headingId);

    for (const entry of history.invalid.sessions) {
      listaInvalida.append(crearFilaSesion(entry, "invalido"));
    }

    grupoInvalido.append(tituloInvalido, listaInvalida);
    contenedorHistorial.append(grupoInvalido);
  }
}

function actualizarBotonHistorial(canOpenHistory) {
  if (!canOpenHistory) {
    botonHistorial.hidden = true;
    botonHistorial.setAttribute("aria-expanded", "false");
    botonHistorial.textContent = StudyLogic.SESSION_TEXTS.showHistory;
    return;
  }

  botonHistorial.hidden = false;
  botonHistorial.setAttribute("aria-expanded", historialAbierto ? "true" : "false");
  botonHistorial.textContent = historialAbierto
    ? StudyLogic.SESSION_TEXTS.hideHistory
    : StudyLogic.SESSION_TEXTS.showHistory;
}

function mostrarSesiones() {
  const views = StudyLogic.buildSessionViews(sesiones, fechaDeHoy());

  // Sin más de 5 sesiones no se puede abrir el historial.
  if (!views.canOpenHistory) {
    historialAbierto = false;
  }

  actualizarBotonHistorial(views.canOpenHistory);

  listaSesiones.innerHTML = "";
  contenedorHistorial.innerHTML = "";

  if (historialAbierto) {
    listaSesiones.hidden = true;
    textoSinSesiones.hidden = true;
    contenedorHistorial.hidden = false;
    pintarHistorial(views.history);
    return;
  }

  listaSesiones.hidden = false;
  textoSinSesiones.hidden = views.total > 0;
  contenedorHistorial.hidden = true;

  for (const entry of views.main) {
    listaSesiones.append(crearFilaSesion(entry, "principal"));
  }
}

botonHistorial.addEventListener("click", () => {
  historialAbierto = !historialAbierto;
  mostrarSesiones();
});

seccionSesiones.addEventListener("keydown", (evento) => {
  if (evento.key !== "Escape" || !historialAbierto) return;

  historialAbierto = false;
  mostrarSesiones();
  botonHistorial.focus();
});

// ----- Eliminar sesiones -----

function enfocarTrasEliminar(grupo, posicion) {
  if (historialAbierto) {
    if (grupo === "invalido") {
      const grupoInvalido = contenedorHistorial.querySelector(".historial-sin-fecha");
      const botones = grupoInvalido
        ? grupoInvalido.querySelectorAll(".sesion-eliminar")
        : [];

      if (botones.length > 0) {
        botones[Math.min(posicion, botones.length - 1)].focus({ preventScroll: true });
      } else {
        tituloSesiones.focus({ preventScroll: true });
      }
      return;
    }

    if (grupo.startsWith("mes:")) {
      const claveMes = grupo.slice(4);
      const tituloMes = document.getElementById(`mes-${claveMes}`);
      const bloqueMes = tituloMes ? tituloMes.parentElement : null;
      const botones = bloqueMes ? bloqueMes.querySelectorAll(".sesion-eliminar") : [];

      if (botones.length > 0) {
        botones[Math.min(posicion, botones.length - 1)].focus({ preventScroll: true });
      } else if (tituloMes) {
        tituloMes.focus({ preventScroll: true });
      } else {
        tituloSesiones.focus({ preventScroll: true });
      }
      return;
    }
  }

  const botones = listaSesiones.querySelectorAll(".sesion-eliminar");
  if (botones.length > 0) {
    botones[Math.min(posicion, botones.length - 1)].focus();
  } else {
    tituloSesiones.focus();
  }
}

function eliminarSesion(storedIndex, botonOrigen, creadaEnEsperada) {
  const indiceValido =
    Number.isInteger(storedIndex) &&
    storedIndex >= 0 &&
    storedIndex < sesiones.length &&
    StudyLogic.isSessionRecord(sesiones[storedIndex]);

  if (!indiceValido) return;

  if (
    creadaEnEsperada !== undefined &&
    !Object.is(sesiones[storedIndex].creadaEn, creadaEnEsperada)
  ) {
    return;
  }

  const teniaFoco = botonOrigen === document.activeElement;
  const historialEstabaAbierto = historialAbierto;
  const grupo =
    botonOrigen && botonOrigen.dataset.grupo ? botonOrigen.dataset.grupo : "principal";

  const filaOrigen = botonOrigen ? botonOrigen.closest(".sesion") : null;
  const listaOrigen = filaOrigen ? filaOrigen.parentElement : null;
  const posicion =
    filaOrigen && listaOrigen
      ? Math.max(0, Array.from(listaOrigen.children).indexOf(filaOrigen))
      : 0;

  const confirmar = confirm("¿Eliminar esta sesión?");
  if (!confirmar) return;

  const scrollPrevio = window.scrollY;

  sesiones.splice(storedIndex, 1);
  guardarSesiones();
  mostrarSesiones();
  mostrarRacha();

  if (historialEstabaAbierto && historialAbierto) {
    window.scrollTo(0, scrollPrevio);
  }

  if (!teniaFoco) return;

  // Si al eliminar se cierra el historial por bajar a 5 o menos, el foco
  // no puede quedarse en un botón que ya no existe.
  if (historialEstabaAbierto && !historialAbierto) {
    tituloSesiones.focus();
    return;
  }

  enfocarTrasEliminar(grupo, posicion);

  if (historialEstabaAbierto && historialAbierto) {
    window.scrollTo(0, scrollPrevio);
  }
}

// ----- Mapa de calor -----

// Lee el objetivo guardado sin tocar las sesiones ni sobrescribir datos corruptos.
function readGoal() {
  let rawValue;
  try {
    rawValue = localStorage.getItem(GOAL_STORAGE_KEY);
  } catch (error) {
    return {
      goal: StudyLogic.DEFAULT_GOAL_MINUTES,
      notice: "No se pudo leer el objetivo guardado. Se usan 60 min durante esta visita.",
    };
  }

  const resolved = StudyLogic.resolveGoal(rawValue);
  if (resolved.status === "invalid") {
    return {
      goal: resolved.goal,
      notice: "El objetivo guardado no es válido. Se usan 60 min durante esta visita.",
    };
  }

  return { goal: resolved.goal, notice: "" };
}

function updateGoalDisplay() {
  goalValue.textContent = `${currentGoal} min`;
}

function showGoalStatus(text) {
  goalError.hidden = true;
  goalError.textContent = "";
  goalStatus.textContent = text;
}

function hideGoalError() {
  goalError.hidden = true;
  goalError.textContent = "";
}

const DAY_LETTERS = ["L", "M", "X", "J", "V", "S", "D"];
const DAY_NAMES = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];

function cellStateText(cell) {
  if (cell.status === "available") return `${cell.totalMinutes} min`;
  if (cell.status === "no-valid-minutes") return "sin minutos válidos (0 min)";
  return "sin sesión";
}

function cellDetailedText(cell) {
  return `${cellStateText(cell)} · ${cell.percentText} · ${StudyLogic.LEVEL_LABELS[cell.level]}`;
}

function cellAriaLabel(cell) {
  const dateText = formatFullDate(cell.date);
  if (cell.isFuture) return `${dateText}: no disponible`;
  return `${dateText}: ${cellStateText(cell)}, ${cell.percentText}, ${StudyLogic.LEVEL_LABELS[cell.level]}`;
}

function findCell(dateText) {
  if (!dateText) return null;
  return mapGrid.querySelector(`.mapa-celda[data-date="${dateText}"]`);
}

function findCellAt(row, column) {
  return mapGrid.querySelector(
    `.mapa-celda[data-row="${row}"][data-column="${column}"]`
  );
}

function positionTooltip() {
  if (!tooltipDate) return;

  const cell = findCell(tooltipDate);
  if (!cell) {
    hideTooltip();
    return;
  }

  const sectionRect = mapSection.getBoundingClientRect();
  const cellRect = cell.getBoundingClientRect();
  const baseLeft = sectionRect.left + mapSection.clientLeft;
  const baseTop = sectionRect.top + mapSection.clientTop;
  const tooltipWidth = mapTooltip.offsetWidth;
  const tooltipHeight = mapTooltip.offsetHeight;

  const maxLeft = Math.max(8, mapSection.clientWidth - tooltipWidth - 8);
  let left = cellRect.left - baseLeft + cellRect.width / 2 - tooltipWidth / 2;
  left = Math.min(Math.max(left, 8), maxLeft);

  let top = cellRect.top - baseTop - tooltipHeight - 8;
  if (top < 8) top = cellRect.bottom - baseTop + 8;
  const maxTop = Math.max(8, mapSection.clientHeight - tooltipHeight - 8);
  top = Math.min(Math.max(top, 8), maxTop);

  mapTooltip.style.left = `${Math.round(left)}px`;
  mapTooltip.style.top = `${Math.round(top)}px`;
}

function showTooltip(cell, source) {
  if (!cell || !currentMap) {
    hideTooltip();
    return;
  }

  const dateText = cell.dataset.date;
  const cellData = currentMap.days.find((day) => day.date === dateText);
  if (!cellData) {
    hideTooltip();
    return;
  }

  tooltipDate = dateText;
  tooltipSource = source;

  mapTooltip.innerHTML = "";
  const title = document.createElement("strong");
  title.textContent = formatFullDate(dateText);
  const detail = document.createElement("span");
  detail.textContent = cellData.isFuture ? "no disponible" : cellDetailedText(cellData);
  mapTooltip.append(title, detail);
  mapTooltip.hidden = false;
  positionTooltip();
}

function hideTooltip() {
  tooltipDate = null;
  tooltipSource = null;
  mapTooltip.hidden = true;
  mapTooltip.textContent = "";
}

function buildCell(cell) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "mapa-celda";
  button.setAttribute("role", "gridcell");
  button.dataset.date = cell.date;
  button.dataset.row = String(cell.row);
  button.dataset.column = String(cell.column);
  button.dataset.nivel = String(cell.level);
  button.tabIndex = cell.date === activeMapDate ? 0 : -1;
  button.setAttribute("aria-label", cellAriaLabel(cell));

  if (cell.isToday) {
    button.classList.add("is-today");
    button.setAttribute("aria-current", "date");
  }

  if (cell.isFuture) {
    button.classList.add("is-future");
    button.setAttribute("aria-disabled", "true");
  }

  button.addEventListener("pointerenter", handleCellPointerEnter);
  button.addEventListener("pointerleave", handleCellPointerLeave);
  return button;
}

function renderHeatMap({ refreshToday = true } = {}) {
  const isFirstRender = currentMap === null;
  const previousScrollLeft = mapScroll.scrollLeft;
  const focusedElement = document.activeElement;
  const previousFocusDate =
    focusedElement &&
    focusedElement.classList &&
    focusedElement.classList.contains("mapa-celda") &&
    mapGrid.contains(focusedElement)
      ? focusedElement.dataset.date
      : null;
  const previousTooltipDate = tooltipDate;
  const previousTooltipSource = tooltipSource;

  // Si solo cambia el objetivo, se conserva el "hoy" del periodo actual.
  const today = refreshToday || isFirstRender ? fechaDeHoy() : currentMap.today;
  const map = StudyLogic.buildHeatMap(sesiones, currentGoal, today);

  const previousActiveDate = previousFocusDate || activeMapDate;
  activeMapDate = map.days.some((day) => day.date === previousActiveDate)
    ? previousActiveDate
    : map.today;

  restoringMap = true;
  mapMonths.innerHTML = "";
  mapGrid.innerHTML = "";

  for (const label of map.monthLabels) {
    const month = document.createElement("span");
    month.className = "mapa-mes";
    month.style.gridColumnStart = String(label.column + 1);
    month.textContent = label.label;
    mapMonths.append(month);
  }

  for (let row = 0; row < 7; row += 1) {
    const rowElement = document.createElement("div");
    rowElement.className = "mapa-fila";
    rowElement.setAttribute("role", "row");

    const dayLabel = document.createElement("div");
    dayLabel.className = "mapa-dia";
    dayLabel.setAttribute("role", "rowheader");
    dayLabel.setAttribute("aria-label", DAY_NAMES[row]);
    dayLabel.textContent = DAY_LETTERS[row];

    rowElement.append(dayLabel);
    for (let column = 0; column < 52; column += 1) {
      rowElement.append(buildCell(map.columns[column].days[row]));
    }
    mapGrid.append(rowElement);
  }

  currentMap = map;
  emptyState.hidden = map.hasAnyValidSession;

  if (isFirstRender) {
    // Al abrir, la semana en curso queda visible en el extremo derecho.
    mapScroll.scrollLeft = Math.max(0, mapScroll.scrollWidth - mapScroll.clientWidth);
  } else {
    mapScroll.scrollLeft = previousScrollLeft;
  }

  const focusCell = previousFocusDate ? findCell(previousFocusDate) : null;
  const tipCell = previousTooltipDate ? findCell(previousTooltipDate) : null;

  if (focusCell) {
    focusCell.focus({ preventScroll: true });
  }
  restoringMap = false;

  if (tipCell) {
    showTooltip(tipCell, previousTooltipSource || "focus");
  } else if (focusCell) {
    showTooltip(focusCell, "focus");
  } else {
    hideTooltip();
  }
}

function updateRovingTabindex() {
  const cells = mapGrid.querySelectorAll(".mapa-celda");
  for (const cell of cells) {
    cell.tabIndex = cell.dataset.date === activeMapDate ? 0 : -1;
  }
}

function setActiveCell(cell) {
  if (!cell) return;
  activeMapDate = cell.dataset.date;
  updateRovingTabindex();
}

function keepCellVisible(cell) {
  if (!cell) return;

  const scrollRect = mapScroll.getBoundingClientRect();
  const cellRect = cell.getBoundingClientRect();
  const rowElement = mapGrid.querySelector(".mapa-fila");
  const dayLabel = mapGrid.querySelector(".mapa-dia");
  const gap = rowElement ? parseFloat(getComputedStyle(rowElement).columnGap) || 0 : 0;
  const dayWidth = dayLabel ? dayLabel.getBoundingClientRect().width : 0;
  const visibleLeft = scrollRect.left + dayWidth + gap;

  if (cellRect.left < visibleLeft) {
    mapScroll.scrollLeft += cellRect.left - visibleLeft - 2;
  } else if (cellRect.right > scrollRect.right) {
    mapScroll.scrollLeft += cellRect.right - scrollRect.right + 2;
  }
}

function handleGridKeydown(event) {
  const cell = event.target.closest(".mapa-celda");
  if (!cell) return;

  const row = Number(cell.dataset.row);
  const column = Number(cell.dataset.column);
  let nextRow = row;
  let nextColumn = column;
  let shouldMove = true;

  switch (event.key) {
    case "ArrowLeft":
      if (column > 0) nextColumn = column - 1;
      else shouldMove = false;
      break;
    case "ArrowRight":
      if (column < 51) nextColumn = column + 1;
      else shouldMove = false;
      break;
    case "ArrowUp":
      if (row > 0) nextRow = row - 1;
      else shouldMove = false;
      break;
    case "ArrowDown":
      if (row < 6) nextRow = row + 1;
      else shouldMove = false;
      break;
    case "Home":
      nextColumn = 0;
      break;
    case "End":
      nextColumn = 51;
      break;
    default:
      return;
  }

  event.preventDefault();
  if (!shouldMove) return;

  const nextCell = findCellAt(nextRow, nextColumn);
  if (!nextCell) return;

  setActiveCell(nextCell);
  nextCell.focus({ preventScroll: true });
  keepCellVisible(nextCell);
  showTooltip(nextCell, "focus");
}

function handleGridFocusIn(event) {
  const cell = event.target.closest(".mapa-celda");
  if (!cell) return;

  activeMapDate = cell.dataset.date;
  updateRovingTabindex();

  if (restoringMap || touchStart) return;

  if (cell.matches(":focus-visible")) {
    keepCellVisible(cell);
    showTooltip(cell, "focus");
  }
}

function handleGridFocusOut(event) {
  if (restoringMap || !tooltipDate || tooltipSource === "touch") return;

  const nextTarget = event.relatedTarget;
  if (!nextTarget || !mapGrid.contains(nextTarget)) {
    hideTooltip();
  }
}

function handleCellPointerEnter(event) {
  if (event.pointerType !== "mouse") return;
  showTooltip(event.currentTarget, "mouse");
}

function handleCellPointerLeave(event) {
  if (event.pointerType !== "mouse") return;

  const cell = event.currentTarget;
  if (tooltipDate !== cell.dataset.date || tooltipSource !== "mouse") return;

  if (document.activeElement === cell && cell.matches(":focus-visible")) {
    showTooltip(cell, "focus");
  } else {
    hideTooltip();
  }
}

function handlePointerDown(event) {
  if (event.pointerType !== "touch") return;

  const cell = event.target.closest(".mapa-celda");
  if (!cell) return;

  touchStart = {
    pointerId: event.pointerId,
    cell,
    x: event.clientX,
    y: event.clientY,
    cancelled: false,
  };
}

function handlePointerMove(event) {
  if (!touchStart || event.pointerId !== touchStart.pointerId) return;

  const dx = event.clientX - touchStart.x;
  const dy = event.clientY - touchStart.y;
  if (Math.hypot(dx, dy) > 8) touchStart.cancelled = true;
}

function handlePointerUp(event) {
  if (!touchStart || event.pointerId !== touchStart.pointerId) return;

  const start = touchStart;
  touchStart = null;
  if (start.cancelled) return;

  const dx = event.clientX - start.x;
  const dy = event.clientY - start.y;
  if (Math.hypot(dx, dy) > 8) return;

  const date = start.cell.dataset.date;
  if (tooltipDate === date && tooltipSource === "touch") {
    hideTooltip();
  } else {
    showTooltip(start.cell, "touch");
  }
}

function handlePointerCancel(event) {
  if (touchStart && event.pointerId === touchStart.pointerId) {
    touchStart = null;
  }
}

function handleOutsidePointerDown(event) {
  if (event.pointerType !== "touch" || !tooltipDate) return;
  if (!mapSection.contains(event.target)) hideTooltip();
}

function handleDocumentKeydown(event) {
  if (event.key === "Escape" && tooltipDate) hideTooltip();
}

function handleMapScroll() {
  if (touchStart) touchStart.cancelled = true;
  if (tooltipDate) positionTooltip();
}

function handleGoalSubmit(event) {
  event.preventDefault();

  const parsed = StudyLogic.parseGoal(goalInput.value);
  if (!parsed.valid) {
    goalError.textContent = `Escribe un número entero entre ${StudyLogic.GOAL_MIN} y ${StudyLogic.GOAL_MAX} minutos. Se mantiene el objetivo anterior.`;
    goalError.hidden = false;
    goalStatus.textContent = "";
    goalInput.focus();
    return;
  }

  currentGoal = parsed.value;
  goalInput.value = String(currentGoal);
  updateGoalDisplay();
  hideGoalError();

  try {
    localStorage.setItem(GOAL_STORAGE_KEY, String(currentGoal));
    goalStatus.textContent = `Objetivo guardado: ${currentGoal} min.`;
  } catch (error) {
    goalStatus.textContent = `Objetivo aplicado durante esta visita: ${currentGoal} min. No se pudo guardar.`;
  }

  renderHeatMap({ refreshToday: false });
}

function initMap() {
  const loadedGoal = readGoal();
  currentGoal = loadedGoal.goal;
  updateGoalDisplay();
  goalInput.value = String(currentGoal);
  if (loadedGoal.notice) showGoalStatus(loadedGoal.notice);

  goalForm.addEventListener("submit", handleGoalSubmit);
  goalForm.addEventListener("input", hideGoalError);
  mapGrid.addEventListener("focusin", handleGridFocusIn);
  mapGrid.addEventListener("focusout", handleGridFocusOut);
  mapGrid.addEventListener("keydown", handleGridKeydown);
  mapGrid.addEventListener("pointerdown", handlePointerDown);
  mapScroll.addEventListener("scroll", handleMapScroll);
  window.addEventListener("pointermove", handlePointerMove);
  window.addEventListener("pointerup", handlePointerUp);
  window.addEventListener("pointercancel", handlePointerCancel);
  window.addEventListener("resize", positionTooltip);
  document.addEventListener("pointerdown", handleOutsidePointerDown);
  document.addEventListener("keydown", handleDocumentKeydown);
}

// ----- Formulario -----

function mostrarError(texto, campo) {
  mensajeError.textContent = texto;
  mensajeError.hidden = false;
  campo.focus();
}

formulario.addEventListener("submit", (evento) => {
  evento.preventDefault();

  const hoy = fechaDeHoy();
  const fecha = campoFecha.value;
  const tema = campoTema.value.trim();
  const minutos = Number(campoMinutos.value);

  // Mantenemos el máximo al día aunque la página siga abierta.
  campoFecha.max = hoy;

  if (!fecha) {
    mostrarError("Elige una fecha.", campoFecha);
    return;
  }

  if (fecha > hoy) {
    mostrarError("La fecha no puede ser posterior a hoy.", campoFecha);
    return;
  }

  if (!tema) {
    mostrarError("Escribe el tema de la sesión.", campoTema);
    return;
  }

  if (!Number.isFinite(minutos) || minutos <= 0) {
    mostrarError("Los minutos deben ser mayores que 0.", campoMinutos);
    return;
  }

  const scrollPrevio = window.scrollY;
  const historialEstabaAbierto = historialAbierto;

  sesiones.push({
    fecha: fecha,
    tema: tema,
    minutos: minutos,
    creadaEn: Date.now(),
  });

  guardarSesiones();
  mostrarSesiones();
  mostrarRacha();

  // Dejamos el formulario listo para la siguiente sesión.
  formulario.reset();
  const nuevoHoy = fechaDeHoy();
  campoFecha.value = nuevoHoy;
  campoFecha.max = nuevoHoy;
  mensajeError.hidden = true;
  campoTema.focus();

  if (historialEstabaAbierto && historialAbierto) {
    window.scrollTo(0, scrollPrevio);
  }
});

// Ocultamos el error en cuanto la persona vuelve a escribir.
formulario.addEventListener("input", () => {
  mensajeError.hidden = true;
});

// ----- Inicio -----

const hoy = fechaDeHoy();
campoFecha.value = hoy;
campoFecha.max = hoy;
initMap();
mostrarSesiones();
mostrarRacha();
