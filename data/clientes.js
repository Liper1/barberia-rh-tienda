import { pedir, leerLista } from "./api";

export async function obtenerClientes() {
  return await leerLista("clientes");
}

export async function obtenerCliente(id) {
  return await pedir("clientes/" + id);
}
