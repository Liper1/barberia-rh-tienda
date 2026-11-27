import { obtenerAccessToken, obtenerRefreshToken, guardarSesion, cerrarSesion, tokenVencido } from "./sesion";

// URL base del backend Spring Boot. Se puede cambiar con la variable NEXT_PUBLIC_API_URL.
export const URL_API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080/api/v1/";

// Rutas que no llevan token ni intentan renovarlo
const RUTAS_SIN_TOKEN = ["auth/login", "auth/refresh", "auth/registro"];

// Se deja en un objeto para poder reemplazarlo en las pruebas (no se puede navegar dentro de Karma)
export const navegacion = {
  irA(ruta) {
    window.location.href = ruta;
  },
};

async function hacerFetch(ruta, metodo, datos, conToken) {
  const opciones = { method: metodo, headers: { "Content-Type": "application/json" } };
  const token = obtenerAccessToken();
  if (conToken && token !== null) {
    opciones.headers.Authorization = "Bearer " + token;
  }
  if (datos !== undefined) {
    opciones.body = JSON.stringify(datos);
  }
  try {
    return await fetch(URL_API + ruta, opciones);
  } catch (error) {
    return null;
  }
}

// Pide un accessToken nuevo con el refreshToken. Devuelve:
// - "ok": se guardaron los tokens nuevos
// - "rechazado": el backend dijo 401/403 (el refresh ya no sirve) -> hay que cerrar la sesión
// - "sin-conexion": no respondió o respondió 5xx -> se conserva la sesión para intentar después
// El backend ROTA el refresh token: cada uno sirve una sola vez y la respuesta trae uno nuevo.
async function pedirRefresh(refresh) {
  const respuesta = await hacerFetch("auth/refresh", "POST", { refreshToken: refresh }, false);
  if (respuesta === null || respuesta.status >= 500) {
    return "sin-conexion";
  }
  if (respuesta.status === 401 || respuesta.status === 403) {
    return "rechazado";
  }
  if (!respuesta.ok) {
    return "sin-conexion";
  }
  guardarSesion(await respuesta.json());
  return "ok";
}

const ESPERA_OTRA_PESTANA_MS = 800;

function esperar(ms) {
  return new Promise((resolver) => setTimeout(resolver, ms));
}

async function renovarToken() {
  const usado = obtenerRefreshToken();
  if (usado === null) {
    return "rechazado";
  }
  const resultado = await pedirRefresh(usado);
  // Si otra pestaña renovó primero, el refresh que usamos ya no sirve,
  // pero en localStorage quedó el nuevo: se reintenta una vez con ese.
  // La otra pestaña puede tardar un poco en guardarlo, por eso se espera un momento antes de rendirse.
  let actual = obtenerRefreshToken();
  if (resultado === "rechazado" && actual === usado) {
    await esperar(ESPERA_OTRA_PESTANA_MS);
    actual = obtenerRefreshToken();
  }
  if (resultado === "rechazado" && actual !== null && actual !== usado) {
    return await pedirRefresh(actual);
  }
  return resultado;
}

// Si varias peticiones necesitan renovar al mismo tiempo, comparten la misma renovación
// (con la rotación, dos refresh simultáneos con el mismo token harían fallar al segundo)
let renovacionEnCurso = null;

function renovarUnaVez() {
  if (renovacionEnCurso === null) {
    renovacionEnCurso = renovarToken().finally(() => {
      renovacionEnCurso = null;
    });
  }
  return renovacionEnCurso;
}

function sesionExpirada(irAlLogin) {
  cerrarSesion();
  if (irAlLogin) {
    // Al volver a entrar, regresa a la página donde estaba
    navegacion.irA("/login?volver=" + encodeURIComponent(window.location.pathname + window.location.search));
  }
  return { ok: false, estado: 401, datos: null, mensaje: "Tu sesión expiró. Vuelve a iniciar sesión.", errores: {} };
}

function sinConexionAlRenovar() {
  return { ok: false, estado: 0, datos: null, mensaje: "No se pudo renovar la sesión porque el servidor no responde. Intenta de nuevo.", errores: {} };
}

// Renueva y dice qué hacer: null si se puede seguir, o el resultado de error para devolver
async function renovarOCortar(ruta) {
  const resultado = await renovarUnaVez();
  if (resultado === "ok") {
    return null;
  }
  if (resultado === "sin-conexion") {
    return sinConexionAlRenovar();
  }
  // En el logout no se redirige: el botón ya se encarga de salir
  return sesionExpirada(ruta !== "auth/logout");
}

// Convierte la respuesta de fetch en { ok, estado, datos, mensaje, errores }.
// Los errores del backend vienen como { estado, mensaje, errores: { campo: mensaje } }.
async function leerRespuesta(respuesta) {
  if (respuesta === null) {
    return { ok: false, estado: 0, datos: null, mensaje: "No se pudo conectar con el servidor. Revisa que el backend esté encendido.", errores: {} };
  }
  let datos = null;
  const texto = await respuesta.text();
  if (texto !== "") {
    try {
      datos = JSON.parse(texto);
    } catch (error) {
      datos = null;
    }
  }
  if (respuesta.ok) {
    return { ok: true, estado: respuesta.status, datos: datos, mensaje: "", errores: {} };
  }
  return {
    ok: false,
    estado: respuesta.status,
    datos: null,
    mensaje: datos !== null && datos.mensaje ? datos.mensaje : "Error " + respuesta.status + " al llamar a la API.",
    errores: datos !== null && datos.errores ? datos.errores : {},
  };
}

// Llamada principal a la API. Agrega el token y, si venció o el backend responde 401,
// renueva el token UNA vez y repite la llamada. Si el backend rechaza el refresh (401/403),
// cierra la sesión; si el servidor no responde, conserva la sesión y devuelve estado 0.
export async function pedir(ruta, metodo = "GET", datos) {
  const conToken = !RUTAS_SIN_TOKEN.includes(ruta);
  const haySesion = obtenerRefreshToken() !== null;

  if (conToken && haySesion && tokenVencido(obtenerAccessToken())) {
    const corte = await renovarOCortar(ruta);
    if (corte !== null) {
      return corte;
    }
  }

  let respuesta = await hacerFetch(ruta, metodo, datos, conToken);

  if (conToken && haySesion && respuesta !== null && respuesta.status === 401) {
    const corte = await renovarOCortar(ruta);
    if (corte !== null) {
      return corte;
    }
    respuesta = await hacerFetch(ruta, metodo, datos, conToken);
  }

  return await leerRespuesta(respuesta);
}

// Para las lecturas: devuelve los datos o null si hubo un error (como antes con json-server)
export async function leer(ruta) {
  const resultado = await pedir(ruta);
  return resultado.ok ? resultado.datos : null;
}

export async function leerLista(ruta) {
  const lista = await leer(ruta);
  if (lista === null) {
    return [];
  }
  return lista;
}

export async function apiDisponible() {
  const resultado = await pedir("categorias");
  return resultado.estado !== 0;
}

// Texto para mostrar arriba de un formulario: el mensaje y el detalle de cada campo
export function textoDelError(resultado) {
  const detalles = [];
  for (const campo in resultado.errores) {
    // A veces el backend repite el mismo texto en "mensaje" y en "errores": se muestra una vez
    if (resultado.errores[campo] !== resultado.mensaje) {
      detalles.push(resultado.errores[campo]);
    }
  }
  if (detalles.length === 0) {
    return resultado.mensaje;
  }
  return resultado.mensaje + ": " + detalles.join(" ");
}

// Los errores del backend vienen con el nombre del campo ("correo" o "cliente.correo").
// Se deja solo el último nombre para marcar en rojo el campo del formulario.
export function erroresPorCampo(resultado) {
  const errores = {};
  for (const campo in resultado.errores) {
    const partes = campo.split(".");
    errores[partes[partes.length - 1]] = resultado.errores[campo];
  }
  return errores;
}

export function avisarCambio(nombre) {
  window.dispatchEvent(new Event("cambio-" + nombre));
}
