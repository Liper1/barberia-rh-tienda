import { puede } from "@/lib/permisos";

// La sesión se guarda en el localStorage del navegador, así se mantiene al recargar.
// Se guardan los dos tokens y los datos básicos del usuario. Nunca la contraseña.
const CLAVE_ACCESS = "accessToken";
const CLAVE_REFRESH = "refreshToken";
const CLAVE_USUARIO = "usuario";

function avisarCambioSesion() {
  window.dispatchEvent(new Event("cambio-sesion"));
}

// Recibe la respuesta de auth/login o auth/refresh: { accessToken, refreshToken, usuario }
export function guardarSesion(respuesta) {
  const usuario = respuesta.usuario;
  localStorage.setItem(CLAVE_ACCESS, respuesta.accessToken);
  localStorage.setItem(CLAVE_REFRESH, respuesta.refreshToken);
  localStorage.setItem(
    CLAVE_USUARIO,
    JSON.stringify({ id: usuario.id, nombre: usuario.nombre, apellidos: usuario.apellidos, correo: usuario.correo, tipo: usuario.tipo })
  );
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

// Lee el "payload" (la parte del medio) de un JWT. No revisa la firma: eso lo hace el backend.
export function leerPayload(token) {
  try {
    const parte = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(parte));
  } catch (error) {
    return null;
  }
}

// Un token está vencido si su "exp" (segundos desde 1970) ya pasó.
// Se dejan 10 segundos de margen para que no venza en medio de la petición.
export function tokenVencido(token) {
  const payload = leerPayload(token);
  if (payload === null || !payload.exp) {
    return true;
  }
  return payload.exp * 1000 <= Date.now() + 10000;
}

export function obtenerAccessToken() {
  return localStorage.getItem(CLAVE_ACCESS);
}

export function obtenerRefreshToken() {
  return localStorage.getItem(CLAVE_REFRESH);
}

// Devuelve { id, nombre, apellidos, correo, tipo } o null si no hay sesión.
// Si el refresh token ya venció, la sesión no se puede renovar y se borra.
export function obtenerSesion() {
  if (typeof window === "undefined") {
    return null;
  }
  const texto = localStorage.getItem(CLAVE_USUARIO);
  const refresh = obtenerRefreshToken();
  if (texto === null || refresh === null || tokenVencido(refresh)) {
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

// Si el usuario conectado edita sus propios datos, se actualiza el nombre en la barra
export function actualizarSesionDeUsuario(usuario) {
  const sesion = obtenerSesion();
  if (sesion === null || sesion.id !== usuario.id) {
    return;
  }
  localStorage.setItem(
    CLAVE_USUARIO,
    JSON.stringify({ id: usuario.id, nombre: usuario.nombre, apellidos: usuario.apellidos, correo: usuario.correo, tipo: usuario.tipo })
  );
  avisarCambioSesion();
}

export function puedeEntrarAlPanel(sesion) {
  return puede(sesion, "verPanel");
}
