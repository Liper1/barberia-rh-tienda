import { pedir, leer } from "./api";
import { guardarSesion } from "./sesion";

// Llamadas a /auth del backend (login, registro y usuario actual)

// Devuelve el resultado de pedir(): { ok, estado, datos, mensaje, errores }.
// Si el login resulta, guarda los tokens y el usuario en el navegador.
export async function iniciarSesion(correo, clave) {
  const resultado = await pedir("auth/login", "POST", { correo: correo.trim().toLowerCase(), clave: clave });
  if (resultado.ok) {
    guardarSesion(resultado.datos);
  }
  return resultado;
}

// Crea una cuenta de tipo Cliente (el backend responde 201 con el usuario, sin tokens)
export async function registrarCliente(datos) {
  return await pedir("auth/registro", "POST", datos);
}

// Datos completos del usuario dueño del token (sirve para cualquier rol)
export async function obtenerUsuarioActual() {
  return await leer("auth/yo");
}

// Solo acepta rutas internas ("/checkout"), para no redirigir a otro sitio
export function rutaDeVuelta(texto) {
  if (texto && texto.startsWith("/") && !texto.startsWith("//")) {
    return texto;
  }
  return null;
}
