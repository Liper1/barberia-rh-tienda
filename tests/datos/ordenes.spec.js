import { crearOrden, obtenerOrdenes, obtenerOrdenPorId, obtenerOrdenesPorUsuario, cambiarEstadoOrden } from "@/data/ordenes";
import { textoDelError } from "@/data/api";
import { crearApiFalsa, entrarComo } from "../mocks/apiFalsa";

// La API falsa calcula como el backend; estas pruebas revisan lo que el frontend ENVÍA
// y que use bien la respuesta (estado, datos, mensaje y errores).
describe("data/ordenes.js (boletas del backend)", () => {
  const cliente = { nombre: "Ana", apellidos: "Pérez", correo: "ana@gmail.com", region: "Biobío", comuna: "Concepción", calle: "Calle 1", departamento: "", indicaciones: "" };
  let db;

  beforeEach(() => {
    db = crearApiFalsa();
  });

  it("al comprar solo envía productoId, cantidad y tarjeta (el precio lo pone el servidor)", async () => {
    entrarComo(db, "cliente@gmail.com");
    const carrito = [{ id: 3, productoId: 3, nombre: "Corte + barba", precio: 1, imagen: "", cantidad: 2 }];

    await crearOrden(cliente, carrito, "4111 1111 1111 1111");

    const llamada = window.fetch.calls.mostRecent().args;
    expect(llamada[0]).toBe("http://localhost:8080/api/v1/boletas");
    expect(llamada[1].method).toBe("POST");
    expect(JSON.parse(llamada[1].body)).toEqual({ cliente: cliente, items: [{ productoId: 3, cantidad: 2 }], tarjeta: "4111 1111 1111 1111" });
  });

  it("crearOrden devuelve la boleta que calculó el servidor (estado, número y total) sin recalcular nada", async () => {
    entrarComo(db, "cliente@gmail.com");
    const cuposAntes = db.productos[2].stock;

    const resultado = await crearOrden(cliente, [{ productoId: 3, cantidad: 2 }], "4111111111111111");

    expect(resultado.ok).toBeTrue();
    expect(resultado.estado).toBe(201);
    expect(resultado.datos.estado).toBe("Pagada");
    expect(resultado.datos.numero).toBe(10003);
    expect(resultado.datos.total).toBe(8990 * 2);
    expect(resultado.datos.motivo).toBe("");
    expect(db.productos[2].stock).toBe(cuposAntes - 2);
  });

  it("si el backend rechaza la cantidad (más de 99), crearOrden propaga el 400 con el error del ítem", async () => {
    entrarComo(db, "cliente@gmail.com");

    const resultado = await crearOrden(cliente, [{ productoId: 1, cantidad: 100 }], "4111111111111111");

    expect(resultado.ok).toBeFalse();
    expect(resultado.estado).toBe(400);
    expect(resultado.errores["items[0].cantidad"]).toBe("Se pueden comprar hasta 99 unidades de cada servicio.");
    expect(textoDelError(resultado)).toContain("hasta 99 unidades");
  });

  it("si el pago se rechaza, entrega la boleta Rechazada con el motivo para la página de error", async () => {
    entrarComo(db, "cliente@gmail.com");

    const resultado = await crearOrden(cliente, [{ productoId: 1, cantidad: 1 }], "4000 0000 0000 0002");

    expect(resultado.datos.estado).toBe("Rechazada");
    expect(resultado.datos.motivo).toBe("El banco rechazó la tarjeta.");
  });

  it("sin sesión no manda token y propaga el 401", async () => {
    const resultado = await crearOrden(cliente, [{ productoId: 1, cantidad: 1 }], "4111111111111111");

    expect(resultado.ok).toBeFalse();
    expect(resultado.estado).toBe(401);
  });

  it("como cliente usa la lista que filtra el backend y una boleta ajena queda en null", async () => {
    entrarComo(db, "cliente@gmail.com");

    const ordenes = await obtenerOrdenes();

    expect(ordenes.length).toBe(1);
    expect(ordenes[0].numero).toBe(10001);
    expect(await obtenerOrdenPorId(2)).toBeNull();
  });

  it("el historial pide ?usuarioId= y el cambio de estado envía PATCH { estado }", async () => {
    entrarComo(db, "admin@duoc.cl");

    const historial = await obtenerOrdenesPorUsuario(4);
    expect(window.fetch.calls.mostRecent().args[0]).toContain("boletas?usuarioId=4");
    expect(historial.length).toBe(1);
    expect(historial[0].numero).toBe(10002);

    const resultado = await cambiarEstadoOrden(2, "Atendida");
    expect(window.fetch.calls.mostRecent().args[1].method).toBe("PATCH");
    expect(JSON.parse(window.fetch.calls.mostRecent().args[1].body)).toEqual({ estado: "Atendida" });
    expect(resultado.datos.estado).toBe("Atendida");

    const rechazada = await cambiarEstadoOrden(2, "Rechazada");
    expect(rechazada.datos.motivo).toBe("Rechazada por el administrador.");
  });

  it("si no quedan cupos para reactivar una boleta, propaga el 409 con el mensaje", async () => {
    entrarComo(db, "admin@duoc.cl");
    await cambiarEstadoOrden(2, "Rechazada");
    db.productos[6].stock = 0;

    const resultado = await cambiarEstadoOrden(2, "Pagada");

    expect(resultado.estado).toBe(409);
    expect(resultado.mensaje).toBe("No quedan cupos suficientes para reactivar la boleta.");
  });

  it("como vendedor propaga el 403 del backend al intentar cambiar el estado", async () => {
    entrarComo(db, "vendedor@duoc.cl");

    expect((await obtenerOrdenes()).length).toBe(2);
    const resultado = await cambiarEstadoOrden(2, "Atendida");
    expect(resultado.estado).toBe(403);
  });
});
