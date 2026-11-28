import { pagarCita, pagoAprobado, nombreEstadoPago, ultimoPagoPorCita, limpiarTarjeta, obtenerPagos, obtenerMetodosPago } from "@/data/pagos";
import { textoDelError } from "@/data/api";
import { crearCita, obtenerCita } from "@/data/citas";
import { crearApiFalsa, entrarComo, URL_FALSA } from "../mocks/apiFalsa";

describe("data/pagos.js (pagar una cita)", () => {
  let db;
  let citaId;

  beforeEach(async () => {
    db = crearApiFalsa();
    entrarComo(db, "cliente@gmail.com");
    const resultado = await crearCita({ servicioId: 2, barberoId: 1, fecha: "2030-01-07", hora: "11:00" });
    citaId = resultado.datos.id;
  });

  it("envía solo citaId, metodoPagoId y el número de la tarjeta sin espacios (el monto lo calcula el servidor)", async () => {
    await pagarCita(citaId, "3", "4111 1111 1111 1111");

    const llamada = window.fetch.calls.mostRecent().args;
    expect(llamada[0]).toBe(URL_FALSA + "pagos");
    expect(JSON.parse(llamada[1].body)).toEqual({ citaId: citaId, metodoPagoId: 3, tarjeta: "4111111111111111" });
  });

  it("con una tarjeta válida el pago queda Pagado y la cita Confirmada", async () => {
    const resultado = await pagarCita(citaId, 1, "4111 1111 1111 1111");

    expect(resultado.ok).toBeTrue();
    expect(pagoAprobado(resultado.datos)).toBeTrue();
    expect(resultado.datos.monto).toBe(8000);
    expect((await obtenerCita(citaId)).datos.estadoCita.nombre).toBe("Confirmada");
  });

  it("con la tarjeta 4000 0000 0000 0002 el pago queda Rechazado y la cita sigue pendiente", async () => {
    const resultado = await pagarCita(citaId, 1, "4000 0000 0000 0002");

    expect(resultado.ok).toBeTrue();
    expect(nombreEstadoPago(resultado.datos)).toBe("Rechazado");
    expect((await obtenerCita(citaId)).datos.estadoCita.nombre).toBe("Pendiente");
  });

  it("si la cita ya está pagada, muestra el 409 del backend", async () => {
    await pagarCita(citaId, 1, "4111111111111111");

    const otra = await pagarCita(citaId, 1, "4111111111111111");

    expect(otra.ok).toBeFalse();
    expect(otra.estado).toBe(409);
    expect(otra.mensaje).toBe("La cita ya está pagada o cancelada.");
  });

  it("el cliente solo ve sus pagos", async () => {
    await pagarCita(citaId, 1, "4111111111111111");

    const pagos = await obtenerPagos();

    expect(pagos.map((p) => p.citaId).sort()).toEqual([1, citaId]);
  });

  it("un 400 con el mapa de campos del backend se muestra en el campo tarjeta", async () => {
    const resultado = await pagarCita(citaId, 3, "4111");

    expect(resultado.estado).toBe(400);
    expect(resultado.errores).toEqual({ tarjeta: "La tarjeta debe tener 16 dígitos" });
    expect(textoDelError(resultado)).toBe("Revisa los datos marcados: La tarjeta debe tener 16 dígitos");
  });

  it("obtenerMetodosPago deja solo los de tarjeta", async () => {
    const metodos = await obtenerMetodosPago();

    expect(metodos.map((m) => m.nombre)).toEqual(["Tarjeta de débito", "Tarjeta de crédito"]);
  });

  it("ultimoPagoPorCita prefiere el aprobado y si no, el último intento", () => {
    const pagos = [
      { id: 1, citaId: 5, estadoPago: { nombre: "Rechazado" } },
      { id: 2, citaId: 5, estadoPago: { nombre: "Pagado" } },
      { id: 3, citaId: 6, estadoPago: { nombre: "Rechazado" } },
      { id: 4, citaId: 6, estadoPago: { nombre: "Rechazado" } },
    ];

    const porCita = ultimoPagoPorCita(pagos);

    expect(porCita[5].id).toBe(2);
    expect(porCita[6].id).toBe(4);
    expect(limpiarTarjeta("4111-1111 1111 1111")).toBe("4111111111111111");
  });
});
