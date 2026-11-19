import { leer, pedir, leerLista } from "./api";

export async function obtenerCategorias() {
  return await leerLista("categorias");
}

export async function obtenerCategoriaPorId(id) {
  return await leer("categorias/" + id);
}

// crear, actualizar y eliminar devuelven { ok, estado, datos, mensaje, errores } (ver data/api.js)
export async function crearCategoria(datos) {
  return await pedir("categorias", "POST", datos);
}

// PUT: se envía la categoría completa. Los servicios guardan la categoría por id,
// así que al renombrarla no hay que tocar los servicios.
export async function actualizarCategoria(id, datos) {
  return await pedir("categorias/" + id, "PUT", datos);
}

export async function eliminarCategoria(id) {
  return await pedir("categorias/" + id, "DELETE");
}
