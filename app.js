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

// Array con todas las sesiones guardadas
let sesiones = cargarSesiones();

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

// ----- Racha -----

function calcularRacha() {
  // Un día cuenta si tiene al menos una sesión.
  const diasConSesion = new Set(sesiones.map((sesion) => sesion.fecha));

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
  const dias = [...new Set(sesiones.map((sesion) => sesion.fecha))]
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
  const hoyCompletado = sesiones.some((sesion) => sesion.fecha === hoy);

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
}

// Pintamos la tira de los últimos 7 días, del más antiguo a hoy.
function mostrarDias() {
  const hoy = fechaDeHoy();
  const diasConSesion = new Set(sesiones.map((sesion) => sesion.fecha));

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

// ----- Lista de sesiones -----

function mostrarSesiones() {
  listaSesiones.innerHTML = "";

  // De la más reciente a la más antigua.
  const ordenadas = [...sesiones].sort((a, b) => {
    if (a.fecha !== b.fecha) {
      return a.fecha < b.fecha ? 1 : -1;
    }
    return b.creadaEn - a.creadaEn;
  });

  textoSinSesiones.hidden = ordenadas.length > 0;

  for (const sesion of ordenadas) {
    const elemento = document.createElement("li");
    elemento.className = "sesion";

    const info = document.createElement("div");
    info.className = "sesion-info";

    const tema = document.createElement("p");
    tema.className = "sesion-tema";
    tema.textContent = sesion.tema;

    const fecha = document.createElement("p");
    fecha.className = "sesion-fecha";
    fecha.textContent = formatearFecha(sesion.fecha);

    const minutos = document.createElement("span");
    minutos.className = "sesion-minutos";
    minutos.textContent = `${sesion.minutos} min`;

    const botonEliminar = document.createElement("button");
    botonEliminar.type = "button";
    botonEliminar.className = "sesion-eliminar";
    botonEliminar.title = "Eliminar sesión";
    botonEliminar.setAttribute(
      "aria-label",
      `Eliminar sesión de ${sesion.tema} del ${formatearFecha(sesion.fecha)}`
    );
    // Icono fijo nuestro: no lleva datos del usuario.
    botonEliminar.innerHTML = `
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
    botonEliminar.addEventListener("click", () => eliminarSesion(sesion.creadaEn));

    const acciones = document.createElement("div");
    acciones.className = "sesion-acciones";

    info.append(tema, fecha);
    acciones.append(minutos, botonEliminar);
    elemento.append(info, acciones);
    listaSesiones.append(elemento);
  }
}

// ----- Eliminar sesiones -----

function eliminarSesion(creadaEn) {
  const confirmar = confirm("¿Eliminar esta sesión?");
  if (!confirmar) return;

  // Buscamos solo la primera coincidencia para no borrar más de una por error.
  const indice = sesiones.findIndex((sesion) => sesion.creadaEn === creadaEn);
  if (indice === -1) return;

  sesiones.splice(indice, 1);
  guardarSesiones();
  mostrarSesiones();
  mostrarRacha();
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
});

// Ocultamos el error en cuanto la persona vuelve a escribir.
formulario.addEventListener("input", () => {
  mensajeError.hidden = true;
});

// ----- Inicio -----

const hoy = fechaDeHoy();
campoFecha.value = hoy;
campoFecha.max = hoy;
mostrarSesiones();
mostrarRacha();
