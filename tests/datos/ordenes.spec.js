import { crearOrden, obtenerOrdenes, obtenerOrdenPorId, obtenerOrdenesPorUsuario, cambiarEstadoOrden } from "@/data/ordenes";
import { crearApiFalsa, entrarComo } from "../mocks/apiFalsa";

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

  it("una compra aprobada vuelve Pagada, con número, total del servidor y cupos descontados", async () => {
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

  it("con la tarjeta de prueba la boleta vuelve Rechazada con el motivo", async () => {
    entrarComo(db, "cliente@gmail.com");

    const resultado = await crearOrden(cliente, [{ productoId: 1, cantidad: 1 }], "4000 0000 0000 0002");

    expect(resultado.datos.estado).toBe("Rechazada");
    expect(resultado.datos.motivo).toBe("El banco rechazó la tarjeta.");
  });

  it("sin sesión no se puede comprar (401)", async () => {
    const resultado = await crearOrden(cliente, [{ productoId: 1, cantidad: 1 }], "4111111111111111");

    expect(resultado.ok).toBeFalse();
    expect(resultado.estado).toBe(401);
  });

  it("el cliente solo recibe sus boletas y no puede ver las de otro", async () => {
    entrarComo(db, "cliente@gmail.com");

    const ordenes = await obtenerOrdenes();

    expect(ordenes.length).toBe(1);
    expect(ordenes[0].numero).toBe(10001);
    expect(await obtenerOrdenPorId(2)).toBeNull();
  });

  it("el administrador filtra el historial por usuario y cambia el estado con PATCH", async () => {
    entrarComo(db, "admin@duoc.cl");

    const historial = await obtenerOrdenesPorUsuario(4);
    expect(window.fetch.calls.mostRecent().args[0]).toContain("boletas?usuarioId=4");
    expect(historial.length).toBe(1);
    expect(historial[0].numero).toBe(10002);

    const resultado = await cambiarEstadoOrden(2, "Atendida");
    expect(window.fetch.calls.mostRecent().args[1].method).toBe("PATCH");
    expect(resultado.datos.estado).toBe("Atendida");
  });

  it("el vendedor ve todas las boletas pero no puede cambiar el estado (403)", async () => {
    entrarComo(db, "vendedor@duoc.cl");

    expect((await obtenerOrdenes()).length).toBe(2);
    const resultado = await cambiarEstadoOrden(2, "Atendida");
    expect(resultado.estado).toBe(403);
  });
});
