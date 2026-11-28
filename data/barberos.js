import { pedir, leer, leerLista } from "./api";

export const DIAS = ["LUNES", "MARTES", "MIERCOLES", "JUEVES", "VIERNES", "SABADO", "DOMINGO"];

const NOMBRES_DIAS = {
  LUNES: "Lunes",
  MARTES: "Martes",
  MIERCOLES: "Miércoles",
  JUEVES: "Jueves",
  VIERNES: "Viernes",
  SABADO: "Sábado",
  DOMINGO: "Domingo",
};

export function textoDia(dia) {
  return NOMBRES_DIAS[dia] || dia;
}

export function nombreBarbero(barbero) {
  if (!barbero) return "";
  return ((barbero.nombres || "") + " " + (barbero.apellidos || "")).trim();
}

export async function obtenerBarberos() {
  return await leerLista("barberos");
}

export async function obtenerBarberosActivos() {
  return await leerLista("barberos/activos");
}

export async function obtenerBarbero(id) {
  return await leer("barberos/" + id);
}

function cuerpoBarbero(datos) {
  return {
    rut: datos.rut.trim(),
    nombres: datos.nombres.trim(),
    apellidos: datos.apellidos.trim(),
    telefono: datos.telefono.trim(),
    email: datos.email.trim(),
    activo: datos.activo !== false,
    especialidad: datos.especialidadId ? { id: Number(datos.especialidadId) } : null,
  };
}

export async function obtenerEspecialidades() {
  return await leerLista("barberos/especialidades");
}

export async function crearBarbero(datos) {
  return await pedir("barberos", "POST", cuerpoBarbero(datos));
}

export async function actualizarBarbero(id, datos) {
  return await pedir("barberos/" + id, "PUT", cuerpoBarbero(datos));
}

export async function eliminarBarbero(id) {
  return await pedir("barberos/" + id, "DELETE");
}

export async function obtenerHorarios(barberoId) {
  return await leerLista("barberos/" + barberoId + "/horarios");
}

export async function agregarHorario(barberoId, horario) {
  return await pedir("barberos/" + barberoId + "/horarios", "POST", {
    diaSemana: horario.diaSemana,
    horaInicio: horario.horaInicio,
    horaFin: horario.horaFin,
  });
}

export async function eliminarHorario(horarioId) {
  return await pedir("barberos/horarios/" + horarioId, "DELETE");
}
