import { pedir, leer } from "./api";
import { guardarSesion, cerrarSesion } from "./sesion";

export async function iniciarSesion(correo, clave) {
  const resultado = await pedir("aut/login", "POST", { correo: correo.trim().toLowerCase(), clave: clave });
  if (resultado.ok) {
    guardarSesion(resultado.datos);
  }
  return resultado;
}

export async function registrarCliente(datos) {
  return await pedir("aut/registrar", "POST", {
    rut: datos.rut.trim(),
    nombres: datos.nombres.trim(),
    apellidos: datos.apellidos.trim(),
    telefono: datos.telefono.trim(),
    correo: datos.correo.trim().toLowerCase(),
    clave: datos.clave,
  });
}

export async function obtenerUsuarioActual() {
  return await leer("aut/yo");
}

export async function salir() {
  cerrarSesion();
}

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
