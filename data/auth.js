import { pedir, leer } from "./api";
import { guardarSesion, cerrarSesion, obtenerAccessToken } from "./sesion";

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

// Cierra la sesión: avisa al backend (invalida el refresh token) y borra el navegador.
// Si el backend no responde, igual se borra la sesión local.
// Está aquí y no en sesion.js para que sesion.js no dependa de api.js (y api.js sí depende de sesion.js).
export async function salir() {
  if (obtenerAccessToken() !== null) {
    await pedir("auth/logout", "POST");
  }
  cerrarSesion();
}

// Para "?volver=": solo acepta rutas de este mismo sitio, para no redirigir a otro.
// Se arma la URL completa y se compara el origen, así "/\evil.com" o "//evil.com" no pasan.
export function rutaDeVuelta(texto) {
  if (!texto) {
    return null;
  }
  try {
    const url = new URL(texto, window.location.origin);
    if (url.origin !== window.location.origin) {
      return null;
    }
    return url.pathname + url.search;
  } catch (error) {
    return null;
  }
}
