import { leer, pedir, leerLista } from "./api";

// El backend nunca devuelve la clave de los usuarios

export async function obtenerUsuarios() {
  return await leerLista("usuarios");
}

export async function obtenerUsuarioPorId(id) {
  return await leer("usuarios/" + id);
}

// crear, actualizar y eliminar devuelven { ok, estado, datos, mensaje, errores } (ver data/api.js)
export async function crearUsuario(datos) {
  return await pedir("usuarios", "POST", datos);
}

// PUT con el usuario completo. Si la clave va vacía, el backend mantiene la actual.
export async function actualizarUsuario(id, datos) {
  return await pedir("usuarios/" + id, "PUT", datos);
}

export async function eliminarUsuario(id) {
  return await pedir("usuarios/" + id, "DELETE");
}
