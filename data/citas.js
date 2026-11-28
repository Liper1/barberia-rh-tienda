import { pedir, leer, leerLista } from "./api";
import { DIAS } from "./barberos";

export const ESTADO_PENDIENTE = "Pendiente";
export const ESTADOS_CITA = ["Pendiente", "Confirmada", "Completada", "Cancelada"];
export const PASO_MINUTOS = 30;

export function diaSemana(fecha) {
  const [anio, mes, dia] = fecha.split("-").map(Number);
  const numero = new Date(anio, mes - 1, dia).getDay();
  return DIAS[(numero + 6) % 7];
}

function sinTildes(texto) {
  return String(texto || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase();
}

export function aMinutos(hora) {
  const [h, m] = String(hora).split(":").map(Number);
  return h * 60 + m;
}

export function aHora(minutos) {
  const h = Math.floor(minutos / 60);
  const m = minutos % 60;
  return String(h).padStart(2, "0") + ":" + String(m).padStart(2, "0");
}

export function fechaDeHoy(ahora = new Date()) {
  return ahora.getFullYear() + "-" + String(ahora.getMonth() + 1).padStart(2, "0") + "-" + String(ahora.getDate()).padStart(2, "0");
}

export function ahoraLocal(ahora = new Date()) {
  return fechaDeHoy(ahora) + "T" + aHora(ahora.getHours() * 60 + ahora.getMinutes());
}

export function horasDisponibles(horarios, fecha, duracion, ocupadas, ahora = new Date()) {
  const dia = diaSemana(fecha);
  const hoy = fechaDeHoy(ahora);
  if (fecha < hoy) {
    return [];
  }
  const minimo = fecha === hoy ? ahora.getHours() * 60 + ahora.getMinutes() : -1;
  const largo = Number(duracion) || PASO_MINUTOS;
  const horas = [];
  horarios.forEach((horario) => {
    if (sinTildes(horario.diaSemana) !== dia) {
      return;
    }
    const fin = aMinutos(horario.horaFin);
    for (let inicio = aMinutos(horario.horaInicio); inicio + largo <= fin; inicio += PASO_MINUTOS) {
      if (inicio <= minimo) {
        continue;
      }
      const choca = ocupadas.some((o) => inicio < aMinutos(o.fin) && aMinutos(o.inicio) < inicio + largo);
      if (!choca) {
        horas.push(aHora(inicio));
      }
    }
  });
  return horas.sort();
}

export function fechaHoraDe(fecha, hora) {
  return fecha + "T" + hora.substring(0, 5) + ":00";
}

export function formatearFechaHora(fechaHora) {
  if (!fechaHora) return "";
  const [fecha, hora] = String(fechaHora).split("T");
  const [anio, mes, dia] = fecha.split("-");
  return dia + "-" + mes + "-" + anio + (hora ? " " + hora.substring(0, 5) : "");
}

export function estadoDeCita(cita) {
  if (!cita) return null;
  return cita.estadoCita || cita.estado || null;
}

export function nombreEstado(cita) {
  const estado = estadoDeCita(cita);
  return estado && estado.nombre ? estado.nombre : "";
}

export function nombreServicioDeCita(cita) {
  return cita.datosServicio && cita.datosServicio.nombre ? cita.datosServicio.nombre : "Servicio #" + cita.servicioId;
}

export function nombreBarberoDeCita(cita) {
  if (cita.datosBarbero && cita.datosBarbero.nombres) {
    return (cita.datosBarbero.nombres + " " + (cita.datosBarbero.apellidos || "")).trim();
  }
  return "Barbero #" + cita.barberoId;
}

export function nombreClienteDeCita(cita) {
  if (cita.datosCliente && cita.datosCliente.nombres) {
    return (cita.datosCliente.nombres + " " + (cita.datosCliente.apellidos || "")).trim();
  }
  return "Cliente #" + cita.clienteId;
}

export function ordenarPorFecha(citas, descendente = true) {
  return [...citas].sort((a, b) => {
    const comparacion = String(a.fechaHora).localeCompare(String(b.fechaHora));
    return descendente ? -comparacion : comparacion;
  });
}

export async function obtenerHorasOcupadas(barberoId, fecha) {
  return await leerLista("citas/ocupadas?barberoId=" + barberoId + "&fecha=" + fecha);
}

export async function crearCita(datos) {
  return await pedir("citas", "POST", {
    barberoId: Number(datos.barberoId),
    servicioId: Number(datos.servicioId),
    fechaHora: fechaHoraDe(datos.fecha, datos.hora),
    observaciones: (datos.observaciones || "").trim(),
  });
}

export async function obtenerCitas() {
  return await leerLista("citas");
}

export async function obtenerCitasDeBarbero(barberoId) {
  return await leerLista("citas/barbero/" + barberoId);
}

export async function obtenerCitasDeCliente(clienteId) {
  return await leerLista("citas/cliente/" + clienteId);
}

export async function obtenerCitasSegunSesion(sesion) {
  if (sesion && sesion.rol === "BARBERO" && sesion.barberoId) {
    return await obtenerCitasDeBarbero(sesion.barberoId);
  }
  if (sesion && sesion.rol === "CLIENTE" && sesion.clienteId) {
    return await obtenerCitasDeCliente(sesion.clienteId);
  }
  return await obtenerCitas();
}

export async function obtenerCita(id) {
  return await pedir("citas/" + id);
}

export async function obtenerEstadosCita() {
  return await leerLista("citas/estados");
}

export async function cambiarEstadoCita(id, estadoId) {
  return await pedir("citas/" + id + "/estado/" + estadoId, "PUT");
}
