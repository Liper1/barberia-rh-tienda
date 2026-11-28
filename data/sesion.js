import { puede } from "@/lib/permisos";

const CLAVE_ACCESS = "accessToken";
const CLAVE_REFRESH = "refreshToken";
const CLAVE_USUARIO = "usuario";

function avisarCambioSesion() {
  window.dispatchEvent(new Event("cambio-sesion"));
}

function numeroONulo(valor) {
  return valor === undefined || valor === null ? null : Number(valor);
}

export function datosDeSesion(usuario, accessToken) {
  const payload = leerPayload(accessToken) || {};
  const datos = usuario || {};
  return {
    id: numeroONulo(datos.id),
    nombre: datos.nombre || datos.nombres || "",
    correo: datos.correo || payload.sub || "",
    rol: String(datos.rol || payload.rol || "").toUpperCase(),
    clienteId: numeroONulo(datos.clienteId !== undefined ? datos.clienteId : payload.clienteId),
    barberoId: numeroONulo(datos.barberoId !== undefined ? datos.barberoId : payload.barberoId),
  };
}

export function guardarSesion(respuesta) {
  localStorage.setItem(CLAVE_ACCESS, respuesta.accessToken);
  if (respuesta.refreshToken) {
    localStorage.setItem(CLAVE_REFRESH, respuesta.refreshToken);
  }
  localStorage.setItem(CLAVE_USUARIO, JSON.stringify(datosDeSesion(respuesta.usuario, respuesta.accessToken)));
  avisarCambioSesion();
}

function borrarDatos() {
  localStorage.removeItem(CLAVE_ACCESS);
  localStorage.removeItem(CLAVE_REFRESH);
  localStorage.removeItem(CLAVE_USUARIO);
}

export function cerrarSesion() {
  borrarDatos();
  avisarCambioSesion();
}

export function leerPayload(token) {
  try {
    const parte = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(parte));
  } catch (error) {
    return null;
  }
}

export function tokenVencido(token) {
  const payload = leerPayload(token);
  if (payload === null || !payload.exp) {
    return true;
  }
  return payload.exp * 1000 <= Date.now() + 10000;
}

function refreshVencido(refresh) {
  const payload = leerPayload(refresh);
  if (payload === null || !payload.exp) {
    return false;
  }
  return payload.exp * 1000 <= Date.now();
}

export function obtenerAccessToken() {
  return localStorage.getItem(CLAVE_ACCESS);
}

export function obtenerRefreshToken() {
  return localStorage.getItem(CLAVE_REFRESH);
}

export function obtenerSesion() {
  if (typeof window === "undefined") {
    return null;
  }
  const texto = localStorage.getItem(CLAVE_USUARIO);
  const refresh = obtenerRefreshToken();
  const access = obtenerAccessToken();
  const sigueValida = refresh !== null ? !refreshVencido(refresh) : access !== null && !tokenVencido(access);
  if (texto === null || !sigueValida) {
    borrarDatos();
    return null;
  }
  try {
    return JSON.parse(texto);
  } catch (error) {
    borrarDatos();
    return null;
  }
}

export function puedeEntrarAlPanel(sesion) {
  return puede(sesion, "verPanel");
}
