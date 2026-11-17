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

// Pide un accessToken nuevo con el refreshToken. Devuelve true si resultó.
async function renovarToken() {
  const refresh = obtenerRefreshToken();
  if (refresh === null) {
    return false;
  }
  const respuesta = await hacerFetch("auth/refresh", "POST", { refreshToken: refresh }, false);
  if (respuesta === null || !respuesta.ok) {
    return false;
  }
  guardarSesion(await respuesta.json());
  return true;
}

// Si varias peticiones necesitan renovar al mismo tiempo, comparten la misma renovación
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
  navegacion.irA("/login");
  return { ok: false, estado: 401, datos: null, mensaje: "Tu sesión expiró. Vuelve a iniciar sesión.", errores: {} };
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
// renueva el token UNA vez y repite la llamada. Si no se puede renovar, cierra la sesión.
export async function pedir(ruta, metodo = "GET", datos) {
  const conToken = !RUTAS_SIN_TOKEN.includes(ruta);
  const haySesion = obtenerRefreshToken() !== null;

  if (conToken && haySesion && tokenVencido(obtenerAccessToken())) {
    if (!(await renovarUnaVez())) {
      return sesionExpirada();
    }
  }

  let respuesta = await hacerFetch(ruta, metodo, datos, conToken);

  if (conToken && haySesion && respuesta !== null && respuesta.status === 401) {
    if (!(await renovarUnaVez())) {
      return sesionExpirada();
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
    detalles.push(resultado.errores[campo]);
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
