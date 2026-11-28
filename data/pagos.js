import { pedir, leerLista } from "./api";

export const PAGO_APROBADO = "Pagado";

export function limpiarTarjeta(numero) {
  return String(numero || "").replace(/\D/g, "");
}

export function nombreEstadoPago(pago) {
  return pago && pago.estadoPago && pago.estadoPago.nombre ? pago.estadoPago.nombre : "";
}

export function pagoAprobado(pago) {
  return nombreEstadoPago(pago) === PAGO_APROBADO;
}

export function ultimoPagoPorCita(pagos) {
  const porCita = {};
  pagos.forEach((pago) => {
    const anterior = porCita[pago.citaId];
    if (!anterior || pagoAprobado(pago) || (!pagoAprobado(anterior) && pago.id > anterior.id)) {
      porCita[pago.citaId] = pago;
    }
  });
  return porCita;
}

export async function pagarCita(citaId, metodoPagoId, tarjeta) {
  return await pedir("pagos", "POST", {
    citaId: Number(citaId),
    metodoPagoId: Number(metodoPagoId),
    tarjeta: limpiarTarjeta(tarjeta),
  });
}

export async function obtenerPagos() {
  return await leerLista("pagos");
}

export async function obtenerPago(id) {
  return await pedir("pagos/" + id);
}

export async function obtenerPagosDeCita(citaId) {
  return await leerLista("pagos/cita/" + citaId);
}

export function soloTarjetas(metodos) {
  const tarjetas = metodos.filter((m) => String(m.nombre).toLowerCase().includes("tarjeta"));
  return tarjetas.length > 0 ? tarjetas : metodos;
}

export async function obtenerMetodosPago() {
  return soloTarjetas(await leerLista("pagos/metodos"));
}
