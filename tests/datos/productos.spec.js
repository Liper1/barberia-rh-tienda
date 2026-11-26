import {
  obtenerProductos,
  obtenerProductoPorId,
  crearProducto,
  actualizarProducto,
  eliminarProducto,
  obtenerProductosCriticos,
  obtenerProductosPorCategoria,
  obtenerProductosEnOferta,
  filtrarProductos,
} from "@/data/productos";
import { crearApiFalsa, entrarComo } from "../mocks/apiFalsa";
import { productosPrueba } from "../datos-prueba";

describe("data/productos.js (CRUD contra la API simulada)", () => {
  let db;
  const nuevo = { codigo: "SER-099", nombre: "Corte infantil", categoria: "Cortes", descripcion: "", duracion: 25, precio: 4000, precioOferta: null, stock: 10, stockCritico: 2, imagen: "/img/servicios/corte.jpg" };

  beforeEach(() => {
    db = crearApiFalsa();
  });

  it("obtenerProductos pide GET /productos (público) y devuelve los 7 servicios", async () => {
    const productos = await obtenerProductos();

    expect(window.fetch.calls.mostRecent().args[0]).toBe("http://localhost:8080/api/v1/productos");
    expect(productos.length).toBe(7);
    expect(productos[0].id).toBe(1);
  });

  it("crearProducto hace un POST con el token del administrador y el backend asigna un id numérico", async () => {
    entrarComo(db, "admin@duoc.cl");

    const resultado = await crearProducto(nuevo);

    expect(resultado.ok).toBeTrue();
    expect(resultado.estado).toBe(201);
    expect(typeof resultado.datos.id).toBe("number");
    expect((await obtenerProductoPorId(resultado.datos.id)).nombre).toBe("Corte infantil");
  });

  it("actualizarProducto hace un PUT con el servicio completo", async () => {
    entrarComo(db, "admin@duoc.cl");
    const actual = await obtenerProductoPorId(1);

    const resultado = await actualizarProducto(1, { ...actual, precio: 5500 });

    const llamada = window.fetch.calls.mostRecent().args;
    expect(llamada[1].method).toBe("PUT");
    expect(JSON.parse(llamada[1].body).nombre).toBe("Corte de cabello");
    expect(resultado.datos.precio).toBe(5500);
  });

  it("envía la version leída y propaga el 409 si otra persona cambió el servicio", async () => {
    entrarComo(db, "admin@duoc.cl");
    const leido = await obtenerProductoPorId(1);
    // Otra persona edita primero
    await actualizarProducto(1, { ...leido, precio: 5100 });

    const resultado = await actualizarProducto(1, { ...leido, precio: 5200 });

    expect(JSON.parse(window.fetch.calls.mostRecent().args[1].body).version).toBe(leido.version);
    expect(resultado.estado).toBe(409);
    expect(resultado.mensaje).toBe("El servicio fue modificado por otra persona. Recarga y vuelve a intentar.");
  });

  it("sin ser administrador propaga el 403 y el mensaje del backend", async () => {
    entrarComo(db, "vendedor@duoc.cl");

    const resultado = await crearProducto(nuevo);

    expect(resultado.ok).toBeFalse();
    expect(resultado.estado).toBe(403);
    expect(resultado.mensaje).toBe("No tienes permiso para realizar esta acción.");
  });

  it("eliminarProducto hace un DELETE y devuelve 404 si ya no existe", async () => {
    entrarComo(db, "admin@duoc.cl");

    expect((await eliminarProducto(5)).ok).toBeTrue();
    expect(await obtenerProductoPorId(5)).toBeNull();
    expect((await eliminarProducto(5)).estado).toBe(404);
  });

  it("obtenerProductosCriticos devuelve los servicios con cupos bajo el cupo crítico", async () => {
    const criticos = await obtenerProductosCriticos();

    const codigos = [];
    criticos.forEach((producto) => {
      expect(producto.stock).toBeLessThanOrEqual(producto.stockCritico);
      codigos.push(producto.codigo);
    });
    expect(codigos).toContain("SER-007");
  });

  it("separa por categoría y lista las ofertas", async () => {
    const barba = await obtenerProductosPorCategoria("Barba");
    const ofertas = await obtenerProductosEnOferta();

    expect(barba.length).toBe(3);
    expect(ofertas.length).toBe(2);
  });

  it("filtrarProductos busca por nombre sin importar mayúsculas y puede ocultar los sin cupos", () => {
    expect(filtrarProductos(productosPrueba, "DEGRADADO", false).length).toBe(1);
    expect(filtrarProductos(productosPrueba, "", true).length).toBe(2);
    expect(filtrarProductos(productosPrueba, "toalla", true).length).toBe(0);
  });
});
