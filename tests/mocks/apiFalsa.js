import { guardarSesion } from "@/data/sesion";

export const URL_FALSA = "http://localhost:9090/api/v1/";

const CLAVES = {
  "admin@duoc.cl": "admin123",
  "barbero@duoc.cl": "barbero1",
  "cliente@gmail.com": "cliente1",
};

const TARJETA_RECHAZADA = "4000000000000002";

function datosIniciales() {
  const categorias = [
    { id: 1, nombre: "Cortes" },
    { id: 2, nombre: "Barba" },
    { id: 3, nombre: "Tratamientos" },
  ];
  return {
    usuarios: [
      { id: 1, nombre: "Felipe", correo: "admin@duoc.cl", rol: "ADMIN", clienteId: null, barberoId: null },
      { id: 2, nombre: "Pedro", correo: "barbero@duoc.cl", rol: "BARBERO", clienteId: null, barberoId: 1 },
      { id: 3, nombre: "Matías", correo: "cliente@gmail.com", rol: "CLIENTE", clienteId: 1, barberoId: null },
    ],
    categorias: categorias,
    servicios: [
      { id: 1, nombre: "Corte de cabello", descripcion: "", duracion: 30, precio: 7000, activo: true, categoria: categorias[0] },
      { id: 2, nombre: "Corte degradado", descripcion: "", duracion: 45, precio: 8000, activo: true, categoria: categorias[0] },
      { id: 3, nombre: "Arreglo de barba", descripcion: "", duracion: 20, precio: 4500, activo: true, categoria: categorias[1] },
      { id: 4, nombre: "Toalla caliente y limpieza facial", descripcion: "", duracion: 30, precio: 8000, activo: false, categoria: categorias[2] },
    ],
    barberos: [
      { id: 1, rut: "11111111-1", nombres: "Pedro", apellidos: "Silva", telefono: "+56911111111", email: "pedro@barberia.cl", activo: true },
      { id: 2, rut: "22222222-2", nombres: "Juan", apellidos: "Rojas", telefono: "+56922222222", email: "juan@barberia.cl", activo: true },
    ],
    horarios: [
      { id: 1, barberoId: 1, diaSemana: "LUNES", horaInicio: "09:00:00", horaFin: "12:00:00" },
      { id: 2, barberoId: 1, diaSemana: "MARTES", horaInicio: "09:00:00", horaFin: "12:00:00" },
      { id: 3, barberoId: 2, diaSemana: "SABADO", horaInicio: "10:00:00", horaFin: "14:00:00" },
    ],
    clientes: [
      { id: 1, rut: "19011022-K", nombres: "Matías", apellidos: "González", telefono: "+56933333333", email: "cliente@gmail.com", fechaRegistro: "2026-11-01" },
    ],
    estados: [
      { id: 1, nombre: "Pendiente" },
      { id: 2, nombre: "Confirmada" },
      { id: 3, nombre: "Completada" },
      { id: 4, nombre: "Cancelada" },
    ],
    citas: [
      { id: 1, fechaHora: "2030-01-07T10:00:00", observaciones: "", estadoCita: { id: 2, nombre: "Confirmada" }, clienteId: 1, barberoId: 1, servicioId: 1 },
      { id: 2, fechaHora: "2030-01-12T11:00:00", observaciones: "", estadoCita: { id: 1, nombre: "Pendiente" }, clienteId: 2, barberoId: 2, servicioId: 3 },
    ],
    metodos: [
      { id: 1, nombre: "Efectivo" },
      { id: 2, nombre: "Tarjeta de débito" },
      { id: 3, nombre: "Tarjeta de crédito" },
    ],
    pagos: [{ id: 1, citaId: 1, monto: 7000, fechaPago: "2026-11-30T12:00:00", estadoPago: { id: 2, nombre: "Pagado" }, metodoPago: { id: 3, nombre: "Tarjeta de crédito" }, observaciones: "" }],
  };
}

export function crearTokenFalso(usuario, uso, segundos, version) {
  const payload = { sub: usuario.correo, uid: usuario.id, rol: usuario.rol, uso: uso, ver: version || 0, exp: Math.floor(Date.now() / 1000) + segundos };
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
  return respuesta(estado, { mensaje: mensaje, errores: errores || {} });
}

function conLinks(objeto, ruta) {
  return { ...objeto, _links: { self: { href: URL_FALSA + ruta + "/" + objeto.id } } };
}

function coleccionHateoas(lista, nombre, ruta) {
  const embebido = {};
  embebido[nombre] = lista.map((o) => conLinks(o, ruta));
  return { _embedded: embebido, _links: { self: { href: URL_FALSA + ruta } } };
}

function siguienteId(lista) {
  return lista.reduce((mayor, o) => Math.max(mayor, o.id), 0) + 1;
}

function versionDe(db, usuario) {
  return db.versionToken[usuario.id] || 0;
}

function tokensDe(db, usuario) {
  return {
    accessToken: crearTokenFalso(usuario, "access", 900),
    refreshToken: crearTokenFalso(usuario, "refresh", 7 * 24 * 3600, versionDe(db, usuario)),
    expiraEn: 900,
    usuario: usuario,
  };
}

export function entrarComo(db, correo) {
  const usuario = db.usuarios.find((u) => u.correo === correo);
  guardarSesion(tokensDe(db, usuario));
  return usuario;
}

function aMin(hora) {
  const [h, m] = hora.split(":").map(Number);
  return h * 60 + m;
}

function citaCompleta(db, cita) {
  const servicio = db.servicios.find((s) => s.id === cita.servicioId);
  const barbero = db.barberos.find((b) => b.id === cita.barberoId);
  return {
    ...cita,
    datosServicio: servicio ? { nombre: servicio.nombre, duracion: servicio.duracion, precio: servicio.precio } : null,
    datosBarbero: barbero ? { nombres: barbero.nombres, apellidos: barbero.apellidos } : null,
  };
}

function ocupadas(db, barberoId, fecha) {
  const lista = [];
  db.citas.forEach((cita) => {
    if (cita.barberoId !== barberoId || !cita.fechaHora.startsWith(fecha) || cita.estadoCita.nombre === "Cancelada") {
      return;
    }
    const inicio = cita.fechaHora.substring(11, 16);
    const duracion = db.servicios.find((s) => s.id === cita.servicioId).duracion;
    const fin = aMin(inicio) + duracion;
    lista.push({ inicio: inicio, fin: String(Math.floor(fin / 60)).padStart(2, "0") + ":" + String(fin % 60).padStart(2, "0") });
  });
  return lista;
}

function crearCitaFalsa(db, cuerpo, usuario) {
  const servicio = db.servicios.find((s) => s.id === cuerpo.servicioId);
  if (!servicio || !servicio.activo) {
    return error(400, "El servicio no existe o no está activo.");
  }
  const fecha = cuerpo.fechaHora.substring(0, 10);
  const inicio = aMin(cuerpo.fechaHora.substring(11, 16));
  const choca = ocupadas(db, cuerpo.barberoId, fecha).some((o) => inicio < aMin(o.fin) && aMin(o.inicio) < inicio + servicio.duracion);
  if (choca) {
    return error(409, "El barbero ya tiene una cita en ese horario.");
  }
  const cita = {
    id: siguienteId(db.citas),
    fechaHora: cuerpo.fechaHora,
    observaciones: cuerpo.observaciones,
    estadoCita: { id: 1, nombre: "Pendiente" },
    clienteId: usuario.rol === "CLIENTE" ? usuario.clienteId : cuerpo.clienteId,
    barberoId: cuerpo.barberoId,
    servicioId: cuerpo.servicioId,
  };
  db.citas.push(cita);
  return respuesta(201, conLinks(citaCompleta(db, cita), "citas"));
}

function crearPagoFalso(db, cuerpo, usuario) {
  const cita = db.citas.find((c) => c.id === cuerpo.citaId);
  if (!cita) {
    return error(404, "No existe la cita.");
  }
  if (usuario.rol === "CLIENTE" && cita.clienteId !== usuario.clienteId) {
    return error(403, "No tienes permiso para realizar esta acción.");
  }
  if (cita.estadoCita.nombre !== "Pendiente") {
    return error(409, "La cita ya está pagada o cancelada.");
  }
  if (!/^\d{16}$/.test(cuerpo.tarjeta || "")) {
    return respuesta(400, { tarjeta: "La tarjeta debe tener 16 dígitos" });
  }
  const aprobado = cuerpo.tarjeta !== TARJETA_RECHAZADA;
  const pago = {
    id: siguienteId(db.pagos),
    citaId: cita.id,
    monto: db.servicios.find((s) => s.id === cita.servicioId).precio,
    fechaPago: "2026-12-01T12:00:00",
    estadoPago: aprobado ? { id: 2, nombre: "Pagado" } : { id: 4, nombre: "Rechazado" },
    metodoPago: db.metodos.find((m) => m.id === cuerpo.metodoPagoId),
    observaciones: "Tarjeta terminada en " + cuerpo.tarjeta.substring(12),
  };
  db.pagos.push(pago);
  if (aprobado) {
    cita.estadoCita = { id: 2, nombre: "Confirmada" };
  }
  return respuesta(201, conLinks(pago, "pagos"));
}

function rutaPublica(metodo, partes) {
  if (metodo !== "GET") return false;
  if (partes[0] === "servicios" || partes[0] === "barberos") return true;
  return partes[0] === "citas" && partes[1] === "ocupadas";
}

function rolPermitido(usuario, metodo, partes) {
  if (usuario.rol === "ADMIN") return true;
  const coleccion = partes[0];
  if (usuario.rol === "BARBERO") {
    return metodo === "GET" && (coleccion === "citas" || coleccion === "pagos" || coleccion === "servicios");
  }
  if (coleccion === "citas" || coleccion === "pagos") {
    return metodo === "GET" || (metodo === "POST" && partes.length === 1);
  }
  return false;
}

export function crearApiFalsa() {
  localStorage.clear();
  const db = datosIniciales();
  db.rechazarRefresh = false;
  db.refreshCaido = false;
  db.versionToken = {};

  const responder = async (url, opciones) => {
    const metodo = opciones && opciones.method ? opciones.method : "GET";
    const cuerpo = opciones && opciones.body ? JSON.parse(opciones.body) : undefined;
    const cabeceras = opciones && opciones.headers ? opciones.headers : {};
    const [camino, textoConsulta] = url.replace(URL_FALSA, "").split("?");
    const consulta = new URLSearchParams(textoConsulta || "");
    const partes = camino.split("/");

    if (camino === "aut/login") {
      const usuario = db.usuarios.find((u) => u.correo === cuerpo.correo && CLAVES[u.correo] === cuerpo.clave);
      return usuario ? respuesta(200, tokensDe(db, usuario)) : error(401, "Correo o contraseña incorrectos.");
    }
    if (camino === "aut/refresh") {
      if (db.refreshCaido) {
        return error(503, "Servicio no disponible");
      }
      const payload = leerToken(cuerpo.refreshToken, "refresh");
      const usuario = payload !== null ? db.usuarios.find((u) => u.id === payload.uid) : null;
      if (!usuario || db.rechazarRefresh || (payload.ver || 0) !== versionDe(db, usuario)) {
        return error(401, "La sesión ya no es válida. Inicia sesión de nuevo.");
      }
      return respuesta(200, tokensDe(db, usuario));
    }
    if (camino === "aut/registrar") {
      if (db.usuarios.some((u) => u.correo === cuerpo.correo)) {
        return error(409, "El correo " + cuerpo.correo + " ya está registrado.");
      }
      const cliente = { id: siguienteId(db.clientes), rut: cuerpo.rut, nombres: cuerpo.nombres, apellidos: cuerpo.apellidos, telefono: cuerpo.telefono, email: cuerpo.correo };
      db.clientes.push(cliente);
      const nuevo = { id: siguienteId(db.usuarios), nombre: cuerpo.nombres, correo: cuerpo.correo, rol: "CLIENTE", clienteId: cliente.id, barberoId: null };
      CLAVES[nuevo.correo] = cuerpo.clave;
      db.usuarios.push(nuevo);
      return respuesta(201, nuevo);
    }

    let usuario = null;
    if (cabeceras.Authorization && cabeceras.Authorization.startsWith("Bearer ")) {
      const payload = leerToken(cabeceras.Authorization.substring(7), "access");
      if (payload !== null) {
        usuario = db.usuarios.find((u) => u.id === payload.uid) || null;
      }
    }
    const publica = rutaPublica(metodo, partes);
    if (!publica && usuario === null) {
      return error(401, "Debes iniciar sesión.");
    }
    if (camino === "aut/yo") {
      return respuesta(200, usuario);
    }
    if (!publica && !rolPermitido(usuario, metodo, partes)) {
      return error(403, "No tienes permiso para realizar esta acción.");
    }

    if (partes[0] === "servicios") {
      if (partes[1] === "categorias") {
        if (metodo === "POST") {
          const nueva = { id: siguienteId(db.categorias), nombre: cuerpo.nombre };
          db.categorias.push(nueva);
          return respuesta(201, nueva);
        }
        if (metodo === "DELETE") {
          const id = Number(partes[2]);
          if (db.servicios.some((s) => s.categoria.id === id)) {
            return error(409, "No se puede eliminar la categoría porque tiene servicios.");
          }
          db.categorias = db.categorias.filter((c) => c.id !== id);
          return respuesta(204);
        }
        return respuesta(200, db.categorias);
      }
      if (partes[1] === "activos") {
        return respuesta(200, db.servicios.filter((s) => s.activo));
      }
      if (partes.length === 1 && metodo === "POST") {
        const nuevo = { ...cuerpo, id: siguienteId(db.servicios), categoria: db.categorias.find((c) => c.id === cuerpo.categoria.id) };
        db.servicios.push(nuevo);
        return respuesta(201, conLinks(nuevo, "servicios"));
      }
      if (partes.length === 1) {
        return respuesta(200, coleccionHateoas(db.servicios, "servicioList", "servicios"));
      }
      const servicio = db.servicios.find((s) => s.id === Number(partes[1]));
      if (!servicio) {
        return error(404, "No existe el servicio.");
      }
      if (metodo === "DELETE") {
        db.servicios = db.servicios.filter((s) => s !== servicio);
        return respuesta(204);
      }
      return respuesta(200, conLinks(servicio, "servicios"));
    }

    if (partes[0] === "barberos") {
      if (partes[1] === "activos") {
        return respuesta(200, db.barberos.filter((b) => b.activo));
      }
      if (partes.length === 1) {
        return respuesta(200, coleccionHateoas(db.barberos, "barberoList", "barberos"));
      }
      const id = Number(partes[1]);
      if (partes[2] === "horarios") {
        return respuesta(200, db.horarios.filter((h) => h.barberoId === id));
      }
      const barbero = db.barberos.find((b) => b.id === id);
      return barbero ? respuesta(200, conLinks(barbero, "barberos")) : error(404, "No existe el barbero.");
    }

    if (partes[0] === "citas") {
      if (partes[1] === "ocupadas") {
        return respuesta(200, ocupadas(db, Number(consulta.get("barberoId")), consulta.get("fecha")));
      }
      if (partes[1] === "estados") {
        return respuesta(200, db.estados);
      }
      if (partes.length === 1 && metodo === "POST") {
        return crearCitaFalsa(db, cuerpo, usuario);
      }
      const propias = (c) => usuario.rol !== "CLIENTE" || c.clienteId === usuario.clienteId;
      if (partes.length === 1) {
        return respuesta(200, coleccionHateoas(db.citas.filter(propias).map((c) => citaCompleta(db, c)), "citaList", "citas"));
      }
      if (partes[1] === "cliente" || partes[1] === "barbero") {
        const campo = partes[1] === "cliente" ? "clienteId" : "barberoId";
        return respuesta(200, db.citas.filter((c) => c[campo] === Number(partes[2]) && propias(c)).map((c) => citaCompleta(db, c)));
      }
      const cita = db.citas.find((c) => c.id === Number(partes[1]));
      if (!cita || !propias(cita)) {
        return error(404, "No existe la cita.");
      }
      if (partes[2] === "estado") {
        cita.estadoCita = db.estados.find((e) => e.id === Number(partes[3]));
      }
      return respuesta(200, conLinks(citaCompleta(db, cita), "citas"));
    }

    if (partes[0] === "pagos") {
      if (partes[1] === "metodos") {
        return respuesta(200, db.metodos);
      }
      if (partes.length === 1 && metodo === "POST") {
        return crearPagoFalso(db, cuerpo, usuario);
      }
      const propios = (p) => {
        if (usuario.rol !== "CLIENTE") return true;
        const cita = db.citas.find((c) => c.id === p.citaId);
        return cita && cita.clienteId === usuario.clienteId;
      };
      if (partes.length === 1) {
        const visibles = db.pagos.filter(propios);
        return respuesta(200, visibles.length === 0 ? { _links: { self: { href: URL_FALSA + "pagos" } } } : coleccionHateoas(visibles, "pagoList", "pagos"));
      }
      if (partes[1] === "cita") {
        return respuesta(200, db.pagos.filter((p) => p.citaId === Number(partes[2]) && propios(p)));
      }
      const pago = db.pagos.find((p) => p.id === Number(partes[1]));
      return pago && propios(pago) ? respuesta(200, conLinks(pago, "pagos")) : error(404, "No existe el pago.");
    }

    if (partes[0] === "clientes") {
      if (partes.length === 1) {
        return respuesta(200, coleccionHateoas(db.clientes, "clienteList", "clientes"));
      }
      const cliente = db.clientes.find((c) => c.id === Number(partes[1]));
      return cliente ? respuesta(200, conLinks(cliente, "clientes")) : error(404, "No existe el cliente.");
    }

    return error(404, "La ruta no existe");
  };

  db.responder = responder;
  spyOn(window, "fetch").and.callFake(responder);
  return db;
}
