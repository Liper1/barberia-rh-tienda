import { leer, pedir, leerLista } from "./api";

// Las "órdenes" de la tienda son las boletas del backend.
// El backend decide qué ve cada rol: el cliente recibe solo sus boletas.

export async function obtenerOrdenes() {
  return await leerLista("boletas");
}

export async function obtenerOrdenPorId(id) {
  return await leer("boletas/" + id);
}

export async function obtenerOrdenesPorUsuario(usuarioId) {
  return await leerLista("boletas?usuarioId=" + usuarioId);
}

// Solo el administrador. Si pasa a Rechazada el backend devuelve los cupos, y al salir de Rechazada los descuenta.
export async function cambiarEstadoOrden(id, estado) {
  return await pedir("boletas/" + id, "PATCH", { estado: estado });
}

export async function eliminarOrden(id) {
  return await pedir("boletas/" + id, "DELETE");
}

// Compra: se envían solo el producto y la cantidad de cada ítem.
// El backend calcula precios, total, número y fecha, simula el pago y descuenta los cupos.
// Devuelve { ok, estado, datos, mensaje, errores }; en datos viene la boleta con estado "Pagada" o "Rechazada".
export async function crearOrden(cliente, carrito, tarjeta) {
  const items = [];
  carrito.forEach((item) => {
    items.push({ productoId: item.productoId, cantidad: item.cantidad });
  });
  return await pedir("boletas", "POST", { cliente: cliente, items: items, tarjeta: tarjeta });
}
