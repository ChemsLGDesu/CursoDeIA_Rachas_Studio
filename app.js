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

function mostrarRacha() {
  const racha = calcularRacha();
  numeroRacha.textContent = racha;

  if (racha === 0) {
    detalleRacha.textContent = "Registra una sesión para empezar";
  } else if (racha === 1) {
    detalleRacha.textContent = "día seguido";
  } else {
    detalleRacha.textContent = "días seguidos";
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

    info.append(tema, fecha);
    elemento.append(info, minutos);
    listaSesiones.append(elemento);
  }
}

// ----- Formulario -----

function mostrarError(texto, campo) {
  mensajeError.textContent = texto;
  mensajeError.hidden = false;
  campo.focus();
}

formulario.addEventListener("submit", (evento) => {
  evento.preventDefault();

  const fecha = campoFecha.value;
  const tema = campoTema.value.trim();
  const minutos = Number(campoMinutos.value);

  if (!fecha) {
    mostrarError("Elige una fecha.", campoFecha);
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
  campoFecha.value = fechaDeHoy();
  mensajeError.hidden = true;
  campoTema.focus();
});

// Ocultamos el error en cuanto la persona vuelve a escribir.
formulario.addEventListener("input", () => {
  mensajeError.hidden = true;
});

// ----- Inicio -----

campoFecha.value = fechaDeHoy();
mostrarSesiones();
mostrarRacha();
