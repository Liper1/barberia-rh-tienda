import { obtenerAccessToken, obtenerRefreshToken, guardarSesion, cerrarSesion, tokenVencido } from "./sesion";

export const URL_API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:9090/api/v1/";

const RUTAS_SIN_TOKEN = ["aut/login", "aut/refresh", "aut/registrar"];

export const navegacion = {
  irA(ruta) {
    window.location.href = ruta;
  },
};

export function normalizar(datos) {
  if (Array.isArray(datos)) {
    return datos.map(normalizar);
  }
  if (datos === null || typeof datos !== "object") {
    return datos;
  }
  if (datos._embedded && typeof datos._embedded === "object") {
    const listas = Object.values(datos._embedded);
    return listas.length > 0 && Array.isArray(listas[0]) ? normalizar(listas[0]) : [];
  }
  const limpio = {};
  for (const campo in datos) {
    if (campo !== "_links") {
      limpio[campo] = normalizar(datos[campo]);
    }
  }
  return limpio;
}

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

async function pedirRefresh(refresh) {
  const respuesta = await hacerFetch("aut/refresh", "POST", { refreshToken: refresh }, false);
  if (respuesta === null || respuesta.status >= 500) {
    return "sin-conexion";
  }
  if (respuesta.status === 400 || respuesta.status === 401 || respuesta.status === 403) {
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

let renovacionEnCurso = null;

function renovarUnaVez() {
  if (renovacionEnCurso === null) {
    renovacionEnCurso = renovarToken().finally(() => {
      renovacionEnCurso = null;
    });
  }
  return renovacionEnCurso;
}

function sesionExpirada() {
  cerrarSesion();
  navegacion.irA("/login?volver=" + encodeURIComponent(window.location.pathname + window.location.search));
  return { ok: false, estado: 401, datos: null, mensaje: "Tu sesión expiró. Vuelve a iniciar sesión.", errores: {} };
}

function sinConexionAlRenovar() {
  return { ok: false, estado: 0, datos: null, mensaje: "No se pudo renovar la sesión porque el servidor no responde. Intenta de nuevo.", errores: {} };
}

async function renovarOCortar() {
  const resultado = await renovarUnaVez();
  if (resultado === "ok") {
    return null;
  }
  if (resultado === "sin-conexion") {
    return sinConexionAlRenovar();
  }
  return sesionExpirada();
}

function mensajeDeError(estado, datos, texto) {
  if (datos !== null && typeof datos === "object") {
    if (datos.mensaje) return datos.mensaje;
    if (datos.message) return datos.message;
  }
  if (datos === null && texto !== "" && texto.length < 200) {
    return texto;
  }
  if (estado === 401) return "Debes iniciar sesión.";
  if (estado === 403) return "No tienes permiso para realizar esta acción.";
  if (estado === 404) return "No se encontró lo que buscas.";
  if (estado === 503 || estado === 502) return "El servicio no está disponible. Revisa que los microservicios estén encendidos.";
  return "Error " + estado + " al llamar a la API.";
}

const CAMPOS_DE_ERROR = ["mensaje", "message", "status", "estado", "timestamp", "error", "path", "errores"];

function erroresDeValidacion(datos) {
  if (datos === null || typeof datos !== "object" || Array.isArray(datos)) {
    return {};
  }
  if (datos.errores && typeof datos.errores === "object") {
    return datos.errores;
  }
  const errores = {};
  for (const campo in datos) {
    if (!CAMPOS_DE_ERROR.includes(campo) && typeof datos[campo] === "string") {
      errores[campo] = datos[campo];
    }
  }
  return errores;
}

async function leerRespuesta(respuesta) {
  if (respuesta === null) {
    return { ok: false, estado: 0, datos: null, mensaje: "No se pudo conectar con el servidor. Revisa que el gateway y los microservicios estén encendidos.", errores: {} };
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
    return { ok: true, estado: respuesta.status, datos: normalizar(datos), mensaje: "", errores: {} };
  }
  const errores = erroresDeValidacion(datos);
  return {
    ok: false,
    estado: respuesta.status,
    datos: null,
    mensaje: Object.keys(errores).length > 0 && !(datos.mensaje || datos.message) ? "Revisa los datos marcados" : mensajeDeError(respuesta.status, datos, texto),
    errores: errores,
  };
}

export async function pedir(ruta, metodo = "GET", datos) {
  const conToken = !RUTAS_SIN_TOKEN.includes(ruta);
  const haySesion = obtenerRefreshToken() !== null;

  if (conToken && haySesion && tokenVencido(obtenerAccessToken())) {
    const corte = await renovarOCortar();
    if (corte !== null) {
      return corte;
    }
  }

  let respuesta = await hacerFetch(ruta, metodo, datos, conToken);

  if (conToken && haySesion && respuesta !== null && respuesta.status === 401) {
    const corte = await renovarOCortar();
    if (corte !== null) {
      return corte;
    }
    respuesta = await hacerFetch(ruta, metodo, datos, conToken);
  }

  return await leerRespuesta(respuesta);
}

export async function leer(ruta) {
  const resultado = await pedir(ruta);
  return resultado.ok ? resultado.datos : null;
}

export async function leerLista(ruta) {
  const lista = await leer(ruta);
  return Array.isArray(lista) ? lista : [];
}

export async function apiDisponible() {
  const resultado = await pedir("servicios/categorias");
  return resultado.estado !== 0;
}

export function textoDelError(resultado) {
  const detalles = [];
  for (const campo in resultado.errores) {
    if (resultado.errores[campo] !== resultado.mensaje) {
      detalles.push(resultado.errores[campo]);
    }
  }
  if (detalles.length === 0) {
    return resultado.mensaje;
  }
  return resultado.mensaje + ": " + detalles.join(" ");
}

export function erroresPorCampo(resultado) {
  const errores = {};
  for (const campo in resultado.errores) {
    const partes = campo.split(".");
    errores[partes[partes.length - 1]] = resultado.errores[campo];
  }
  return errores;
}
