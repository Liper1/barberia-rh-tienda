import datosIniciales from "./datos-iniciales.json";
import { guardarSesion } from "@/data/sesion";

// API falsa que imita al backend Spring Boot (http://localhost:8080/api/v1/):
// ids numéricos, JWT con access y refresh token (el refresh rota y el logout lo invalida),
// 401 sin token, 403 por rol, 409 por version vieja o cupos, y la compra (POST boletas)
// calculada en el "servidor". Así las pruebas revisan lo que el FRONTEND envía y cómo
// usa las respuestas; las reglas de negocio reales se prueban en el backend.
export const URL_FALSA = "http://localhost:8080/api/v1/";

// Solo para las pruebas: el backend real guarda las claves cifradas con BCrypt
const CLAVES = {
  "admin@duoc.cl": "admin123",
  "vendedor@duoc.cl": "vende123",
  "cliente@gmail.com": "cliente1",
  "javiera@gmail.com": "javi1234",
};

const TARJETA_RECHAZADA = "4000000000000002";

// JWT de mentira: solo importa el payload. La firma no se revisa en las pruebas.
export function crearTokenFalso(usuario, uso, segundos, version) {
  const payload = { sub: String(usuario.id), tipo: usuario.tipo, uso: uso, ver: version || 0, exp: Math.floor(Date.now() / 1000) + segundos };
  const base = btoa(JSON.stringify(payload)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  return "cabecera." + base + ".firma";
}

function leerToken(token, usoEsperado) {
  try {
    const payload = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    if (payload.uso !== usoEsperado || payload.exp * 1000 < Date.now()) {
      return null;
    }
    return payload;
  } catch (error) {
    return null;
  }
}

function respuesta(estado, datos) {
  const texto = datos === undefined ? "" : JSON.stringify(datos);
  return {
    ok: estado >= 200 && estado < 300,
    status: estado,
    text: async () => texto,
    json: async () => JSON.parse(texto),
  };
}

function error(estado, mensaje, errores) {
  return respuesta(estado, { estado: estado, mensaje: mensaje, errores: errores || null });
}

function buscarPorId(lista, id) {
  let encontrado = null;
  lista.forEach((elemento) => {
    if (elemento.id === id) {
      encontrado = elemento;
    }
  });
  return encontrado;
}

function siguienteId(lista) {
  let mayor = 0;
  lista.forEach((elemento) => {
    if (elemento.id > mayor) {
      mayor = elemento.id;
    }
  });
  return mayor + 1;
}

// Como en el backend: cada usuario tiene una versión de token; el refresh solo sirve
// si trae la versión actual, y renovar o hacer logout la sube.
function versionDe(db, usuario) {
  return db.versionToken[usuario.id] || 0;
}

function tokensDe(db, usuario) {
  return {
    accessToken: crearTokenFalso(usuario, "access", 900),
    refreshToken: crearTokenFalso(usuario, "refresh", 7 * 24 * 3600, versionDe(db, usuario)),
    tipoToken: "Bearer",
    expiraEn: 900,
    usuario: usuario,
  };
}

// Guarda en el navegador una sesión válida del usuario, sin pasar por fetch
export function entrarComo(db, correo) {
  let usuario = null;
  db.usuarios.forEach((u) => {
    if (u.correo === correo) {
      usuario = u;
    }
  });
  guardarSesion(tokensDe(db, usuario));
  return usuario;
}

function crearBoleta(db, cuerpo, usuario) {
  const items = [];
  const faltantes = [];
  let total = 0;
  for (let i = 0; i < cuerpo.items.length; i++) {
    const item = cuerpo.items[i];
    if (item.cantidad < 1 || item.cantidad > 99) {
      const errores = {};
      errores["items[" + i + "].cantidad"] = "Se pueden comprar hasta 99 unidades de cada servicio.";
      return error(400, "Hay datos inválidos en la solicitud", errores);
    }
    const producto = buscarPorId(db.productos, item.productoId);
    if (producto === null) {
      return error(404, "No existe el servicio con id " + item.productoId + ".");
    }
    if (producto.stock < item.cantidad) {
      faltantes.push(producto.nombre);
    }
    const precio = producto.precioOferta !== null ? producto.precioOferta : producto.precio;
    items.push({ productoId: producto.id, nombre: producto.nombre, precio: precio, cantidad: item.cantidad });
    total = total + precio * item.cantidad;
  }
  let motivo = "";
  if (faltantes.length > 0) {
    motivo = "No quedan cupos suficientes de: " + faltantes.join(", ") + ".";
  } else if (cuerpo.tarjeta.replace(/\s/g, "") === TARJETA_RECHAZADA) {
    motivo = "El banco rechazó la tarjeta.";
  }
  if (motivo === "") {
    items.forEach((item) => {
      const producto = buscarPorId(db.productos, item.productoId);
      producto.stock = producto.stock - item.cantidad;
      producto.version = producto.version + 1;
    });
  }
  const id = siguienteId(db.boletas);
  const boleta = {
    id: id,
    numero: 10000 + id,
    fecha: "2026-11-30",
    usuarioId: usuario.id,
    estado: motivo === "" ? "Pagada" : "Rechazada",
    motivo: motivo,
    cliente: cuerpo.cliente,
    items: items,
    total: total,
  };
  db.boletas.push(boleta);
  return respuesta(201, boleta);
}

// PATCH de estado: rechazar devuelve los cupos; reactivar los descuenta (409 si no alcanzan)
function cambiarEstado(db, boleta, estado) {
  const estabaRechazada = boleta.estado === "Rechazada";
  const quedaRechazada = estado === "Rechazada";
  if (estabaRechazada && !quedaRechazada) {
    for (let i = 0; i < boleta.items.length; i++) {
      if (buscarPorId(db.productos, boleta.items[i].productoId).stock < boleta.items[i].cantidad) {
        return error(409, "No quedan cupos suficientes para reactivar la boleta.");
      }
    }
  }
  if (estabaRechazada !== quedaRechazada) {
    const signo = quedaRechazada ? 1 : -1;
    boleta.items.forEach((item) => {
      const producto = buscarPorId(db.productos, item.productoId);
      producto.stock = producto.stock + signo * item.cantidad;
    });
  }
  boleta.estado = estado;
  boleta.motivo = quedaRechazada ? "Rechazada por el administrador." : "";
  return respuesta(200, boleta);
}

// Reglas de rol como en los @PreAuthorize del backend
function rolPermitido(usuario, coleccion, metodo, id) {
  const tipo = usuario.tipo;
  if (tipo === "Administrador") {
    return true;
  }
  if (coleccion === "boletas") {
    if (tipo === "Vendedor") {
      return metodo === "GET";
    }
    return metodo === "GET" || metodo === "POST";
  }
  if (coleccion === "usuarios") {
    return tipo === "Cliente" && id === usuario.id && (metodo === "GET" || metodo === "PUT");
  }
  return false;
}

export function crearApiFalsa() {
  localStorage.clear();
  const db = JSON.parse(JSON.stringify(datosIniciales));
  // Si se pone en true, el "servidor" rechaza el refresh token (por ejemplo, usuario borrado)
  db.rechazarRefresh = false;
  // Si se pone en true, el refresh responde 503 (servidor caído)
  db.refreshCaido = false;
  db.versionToken = {};

  // Responde como el backend. Queda en db.responder para que una prueba pueda envolverlo.
  const responder = async (url, opciones) => {
    const metodo = opciones && opciones.method ? opciones.method : "GET";
    const cuerpo = opciones && opciones.body ? JSON.parse(opciones.body) : undefined;
    const cabeceras = opciones && opciones.headers ? opciones.headers : {};
    const partesUrl = url.replace(URL_FALSA, "").split("?");
    const camino = partesUrl[0];
    const consulta = new URLSearchParams(partesUrl[1] || "");
    const partes = camino.split("/");
    const coleccion = partes[0];
    const id = partes[1] !== undefined ? Number(partes[1]) : undefined;

    if (camino === "auth/login") {
      let usuario = null;
      db.usuarios.forEach((u) => {
        if (u.correo === cuerpo.correo && CLAVES[u.correo] === cuerpo.clave) {
          usuario = u;
        }
      });
      if (usuario === null) {
        return error(401, "Correo o contraseña incorrectos.");
      }
      return respuesta(200, tokensDe(db, usuario));
    }
    if (camino === "auth/refresh") {
      if (db.refreshCaido) {
        return error(503, "Servicio no disponible");
      }
      const payload = leerToken(cuerpo.refreshToken, "refresh");
      const usuario = payload !== null ? buscarPorId(db.usuarios, Number(payload.sub)) : null;
      if (usuario === null || db.rechazarRefresh || (payload.ver || 0) !== versionDe(db, usuario)) {
        return error(401, "La sesión ya no es válida. Inicia sesión de nuevo.");
      }
      // Rotación: el refresh usado deja de servir y se entrega uno nuevo
      db.versionToken[usuario.id] = versionDe(db, usuario) + 1;
      return respuesta(200, tokensDe(db, usuario));
    }
    if (camino === "auth/registro") {
      let repetido = false;
      db.usuarios.forEach((u) => {
        if (u.correo === cuerpo.correo) {
          repetido = true;
        }
      });
      if (repetido) {
        return error(409, "El correo " + cuerpo.correo + " ya está registrado.");
      }
      const nuevo = { ...cuerpo, id: siguienteId(db.usuarios), tipo: "Cliente" };
      CLAVES[nuevo.correo] = nuevo.clave;
      delete nuevo.clave;
      db.usuarios.push(nuevo);
      return respuesta(201, nuevo);
    }

    // Usuario del header Authorization (null si no viene o no sirve)
    let usuario = null;
    if (cabeceras.Authorization && cabeceras.Authorization.startsWith("Bearer ")) {
      const payload = leerToken(cabeceras.Authorization.substring(7), "access");
      if (payload !== null) {
        usuario = buscarPorId(db.usuarios, Number(payload.sub));
      }
    }

    const lista = db[coleccion];
    const esPublico = metodo === "GET" && (coleccion === "productos" || coleccion === "categorias");
    if (camino !== "auth/yo" && camino !== "auth/logout" && !Array.isArray(lista)) {
      return error(404, "La ruta no existe");
    }
    if (!esPublico && usuario === null) {
      return error(401, "Debes iniciar sesión para acceder a este recurso.");
    }
    if (camino === "auth/yo") {
      return respuesta(200, usuario);
    }
    if (camino === "auth/logout") {
      db.versionToken[usuario.id] = versionDe(db, usuario) + 1;
      return respuesta(204);
    }
    if (!esPublico && !rolPermitido(usuario, coleccion, metodo, id)) {
      return error(403, "No tienes permiso para realizar esta acción.");
    }

    if (id === undefined) {
      if (metodo === "POST") {
        if (coleccion === "boletas") {
          return crearBoleta(db, cuerpo, usuario);
        }
        const nuevo = { ...cuerpo, id: siguienteId(lista) };
        delete nuevo.clave;
        lista.push(nuevo);
        return respuesta(201, nuevo);
      }
      let resultado = lista;
      if (coleccion === "boletas") {
        resultado = [];
        lista.forEach((b) => {
          if (usuario.tipo === "Cliente" && b.usuarioId !== usuario.id) {
            return;
          }
          if (usuario.tipo !== "Cliente" && consulta.get("usuarioId") !== null && b.usuarioId !== Number(consulta.get("usuarioId"))) {
            return;
          }
          resultado.push(b);
        });
      }
      return respuesta(200, resultado);
    }

    const encontrado = buscarPorId(lista, id);
    if (encontrado === null) {
      return error(404, "No existe el recurso con id " + id + ".");
    }
    if (coleccion === "boletas" && usuario.tipo === "Cliente" && encontrado.usuarioId !== usuario.id) {
      return error(403, "No tienes permiso para realizar esta acción.");
    }
    if (coleccion === "productos" && metodo === "PUT") {
      if (cuerpo.version !== undefined && cuerpo.version !== null && cuerpo.version !== encontrado.version) {
        return error(409, "El servicio fue modificado por otra persona. Recarga y vuelve a intentar.");
      }
      cuerpo.version = encontrado.version + 1;
    }
    if (coleccion === "usuarios" && metodo === "PUT" && id === usuario.id && cuerpo.tipo && cuerpo.tipo !== encontrado.tipo) {
      return error(409, "No puedes cambiar tu propio tipo de usuario.");
    }
    if (coleccion === "boletas" && metodo === "PATCH") {
      return cambiarEstado(db, encontrado, cuerpo.estado);
    }
    if (metodo === "PUT" || metodo === "PATCH") {
      for (const campo in cuerpo) {
        if (campo !== "clave") {
          encontrado[campo] = cuerpo[campo];
        }
      }
    }
    if (metodo === "DELETE") {
      db[coleccion] = lista.filter((elemento) => elemento.id !== id);
      return respuesta(204);
    }
    return respuesta(200, encontrado);
  };

  db.responder = responder;
  spyOn(window, "fetch").and.callFake(responder);
  return db;
}
