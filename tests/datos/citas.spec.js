import {
  diaSemana,
  horasDisponibles,
  fechaHoraDe,
  formatearFechaHora,
  crearCita,
  obtenerHorasOcupadas,
  obtenerCitasSegunSesion,
  ordenarPorFecha,
} from "@/data/citas";
import { obtenerSesion } from "@/data/sesion";
import { crearApiFalsa, entrarComo, URL_FALSA } from "../mocks/apiFalsa";

describe("data/citas.js (agendar)", () => {
  let db;
  const lunes = "2030-01-07";
  const horarioLunes = [{ id: 1, diaSemana: "LUNES", horaInicio: "09:00:00", horaFin: "12:00:00" }];
  const antes = new Date(2029, 0, 1, 8, 0);

  beforeEach(() => {
    db = crearApiFalsa();
  });

  it("diaSemana convierte la fecha al día que usa el backend", () => {
    expect(diaSemana("2030-01-07")).toBe("LUNES");
    expect(diaSemana("2030-01-09")).toBe("MIERCOLES");
    expect(diaSemana("2030-01-13")).toBe("DOMINGO");
  });

  it("horasDisponibles arma bloques de 30 minutos dentro del horario y que alcancen para el servicio", () => {
    expect(horasDisponibles(horarioLunes, lunes, 45, [], antes)).toEqual(["09:00", "09:30", "10:00", "10:30", "11:00"]);
    expect(horasDisponibles(horarioLunes, lunes, 30, [], antes)).toEqual(["09:00", "09:30", "10:00", "10:30", "11:00", "11:30"]);
  });

  it("horasDisponibles quita las horas que chocan con citas ocupadas", () => {
    const ocupadas = [{ inicio: "10:00", fin: "10:30" }];

    expect(horasDisponibles(horarioLunes, lunes, 45, ocupadas, antes)).toEqual(["09:00", "10:30", "11:00"]);
  });

  it("horasDisponibles no ofrece nada si el barbero no trabaja ese día o la fecha ya pasó", () => {
    expect(horasDisponibles(horarioLunes, "2030-01-08", 30, [], antes)).toEqual([]);
    expect(horasDisponibles(horarioLunes, "2028-01-03", 30, [], antes)).toEqual([]);
  });

  it("horasDisponibles para hoy solo ofrece horas que aún no pasan", () => {
    const hoyLunes = new Date(2030, 0, 7, 10, 10);

    expect(horasDisponibles(horarioLunes, lunes, 30, [], hoyLunes)).toEqual(["10:30", "11:00", "11:30"]);
  });

  it("acepta el día con tilde (MIÉRCOLES)", () => {
    const horario = [{ id: 9, diaSemana: "MIÉRCOLES", horaInicio: "09:00", horaFin: "10:00" }];

    expect(horasDisponibles(horario, "2030-01-09", 30, [], antes)).toEqual(["09:00", "09:30"]);
  });

  it("fechaHoraDe y formatearFechaHora usan el formato del contrato", () => {
    expect(fechaHoraDe("2030-01-07", "09:30")).toBe("2030-01-07T09:30:00");
    expect(formatearFechaHora("2030-01-07T09:30:00")).toBe("07-01-2030 09:30");
  });

  it("obtenerHorasOcupadas consulta citas/ocupadas sin sesión", async () => {
    const ocupadas = await obtenerHorasOcupadas(1, lunes);

    expect(window.fetch.calls.mostRecent().args[0]).toBe(URL_FALSA + "citas/ocupadas?barberoId=1&fecha=" + lunes);
    expect(ocupadas).toEqual([{ inicio: "10:00", fin: "10:30" }]);
  });

  it("crearCita envía barberoId, servicioId y fechaHora con el token, y la cita queda pendiente de pago", async () => {
    entrarComo(db, "cliente@gmail.com");

    const resultado = await crearCita({ servicioId: "2", barberoId: "1", fecha: lunes, hora: "11:00", observaciones: " sin máquina " });

    const llamada = window.fetch.calls.mostRecent().args;
    expect(llamada[0]).toBe(URL_FALSA + "citas");
    expect(llamada[1].method).toBe("POST");
    expect(llamada[1].headers.Authorization).toContain("Bearer ");
    expect(JSON.parse(llamada[1].body)).toEqual({ barberoId: 1, servicioId: 2, fechaHora: "2030-01-07T11:00:00", observaciones: "sin máquina" });
    expect(resultado.ok).toBeTrue();
    expect(resultado.datos.estadoCita.nombre).toBe("Pendiente");
    expect(resultado.datos.clienteId).toBe(1);
  });

  it("si la hora choca, devuelve el 409 con el mensaje del backend", async () => {
    entrarComo(db, "cliente@gmail.com");

    const resultado = await crearCita({ servicioId: 2, barberoId: 1, fecha: lunes, hora: "09:30" });

    expect(resultado.ok).toBeFalse();
    expect(resultado.estado).toBe(409);
    expect(resultado.mensaje).toBe("El barbero ya tiene una cita en ese horario.");
  });

  it("sin sesión el backend responde 401 al crear la cita", async () => {
    const resultado = await crearCita({ servicioId: 2, barberoId: 1, fecha: lunes, hora: "11:00" });

    expect(resultado.estado).toBe(401);
  });

  it("obtenerCitasSegunSesion: el barbero pide solo sus citas y el cliente las suyas", async () => {
    entrarComo(db, "barbero@duoc.cl");
    const delBarbero = await obtenerCitasSegunSesion(obtenerSesion());
    expect(window.fetch.calls.mostRecent().args[0]).toBe(URL_FALSA + "citas/barbero/1");
    expect(delBarbero.map((c) => c.id)).toEqual([1]);

    entrarComo(db, "cliente@gmail.com");
    const delCliente = await obtenerCitasSegunSesion(obtenerSesion());
    expect(window.fetch.calls.mostRecent().args[0]).toBe(URL_FALSA + "citas/cliente/1");
    expect(delCliente.length).toBe(1);

    entrarComo(db, "admin@duoc.cl");
    expect((await obtenerCitasSegunSesion(obtenerSesion())).length).toBe(2);
  });

  it("ordenarPorFecha deja primero la más reciente", () => {
    const lista = [{ id: 1, fechaHora: "2030-01-01T10:00:00" }, { id: 2, fechaHora: "2030-02-01T10:00:00" }];

    expect(ordenarPorFecha(lista).map((c) => c.id)).toEqual([2, 1]);
    expect(ordenarPorFecha(lista, false).map((c) => c.id)).toEqual([1, 2]);
  });
});
