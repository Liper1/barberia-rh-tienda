import { URL_API, pedir, leer, textoDelError, erroresPorCampo, apiDisponible, normalizar } from "@/data/api";
import { obtenerServicios, obtenerServicio } from "@/data/servicios";
import { obtenerPagos } from "@/data/pagos";
import { crearApiFalsa, entrarComo } from "../mocks/apiFalsa";

describe("data/api.js (llamadas al gateway)", () => {
  let db;

  beforeEach(() => {
    db = crearApiFalsa();
  });

  it("usa la URL del gateway con el prefijo /api/v1/", async () => {
    expect(URL_API).toBe("http://localhost:9090/api/v1/");

    await obtenerServicios();

    expect(window.fetch.calls.mostRecent().args[0]).toBe("http://localhost:9090/api/v1/servicios");
  });

  it("convierte la colección HATEOAS (_embedded) en un arreglo simple sin _links", async () => {
    const servicios = await obtenerServicios();

    expect(Array.isArray(servicios)).toBeTrue();
    expect(servicios.length).toBe(4);
    expect(servicios[0]._links).toBeUndefined();
    expect(servicios[0].categoria.nombre).toBe("Cortes");
  });

  it("a un objeto le quita los _links y deja el resto igual", async () => {
    const servicio = await obtenerServicio(2);

    expect(servicio).toEqual(jasmine.objectContaining({ id: 2, nombre: "Corte degradado", precio: 8000 }));
    expect(servicio._links).toBeUndefined();
  });

  it("una colección HATEOAS vacía (sin _embedded) queda como lista vacía", async () => {
    db.pagos = [];
    entrarComo(db, "admin@duoc.cl");

    expect(await obtenerPagos()).toEqual([]);
  });

  it("normalizar deja tal cual los arreglos simples y los valores sueltos", () => {
    expect(normalizar([{ id: 1, _links: {} }])).toEqual([{ id: 1 }]);
    expect(normalizar(null)).toBeNull();
    expect(normalizar("texto")).toBe("texto");
    expect(normalizar({ _embedded: { citaList: [{ id: 3, estado: { id: 1, _links: {} } }] } })).toEqual([{ id: 3, estado: { id: 1 } }]);
  });

  it("sin sesión no manda el header Authorization", async () => {
    await obtenerServicios();

    expect(window.fetch.calls.mostRecent().args[1].headers.Authorization).toBeUndefined();
  });

  it("con sesión manda Authorization: Bearer <accessToken>", async () => {
    entrarComo(db, "admin@duoc.cl");
    const token = localStorage.getItem("accessToken");

    const resultado = await pedir("clientes");

    expect(window.fetch.calls.mostRecent().args[1].headers.Authorization).toBe("Bearer " + token);
    expect(resultado.ok).toBeTrue();
    expect(resultado.datos.length).toBe(1);
  });

  it("propaga el estado y el mensaje del error del backend (y leer devuelve null)", async () => {
    entrarComo(db, "barbero@duoc.cl");

    const resultado = await pedir("servicios", "POST", { nombre: "x" });

    expect(resultado.ok).toBeFalse();
    expect(resultado.estado).toBe(403);
    expect(resultado.mensaje).toBe("No tienes permiso para realizar esta acción.");
    expect(await leer("clientes")).toBeNull();
  });

  it("si el error no trae JSON, usa el texto o un mensaje según el estado", async () => {
    window.fetch.and.returnValue(Promise.resolve({ ok: false, status: 503, text: async () => "" }));

    const resultado = await pedir("servicios");

    expect(resultado.estado).toBe(503);
    expect(resultado.mensaje).toContain("microservicios");
  });

  it("sin sesión, un 401 se devuelve tal cual y no intenta renovar", async () => {
    const resultado = await pedir("citas");

    expect(resultado.estado).toBe(401);
    expect(window.fetch.calls.count()).toBe(1);
  });

  it("una respuesta 204 sin cuerpo (DELETE) se lee como correcta", async () => {
    entrarComo(db, "admin@duoc.cl");

    const resultado = await pedir("servicios/4", "DELETE");

    expect(resultado.ok).toBeTrue();
    expect(resultado.estado).toBe(204);
    expect(resultado.datos).toBeNull();
  });

  it("si el gateway está apagado devuelve estado 0 con un mensaje claro", async () => {
    window.fetch.and.returnValue(Promise.reject(new TypeError("Failed to fetch")));

    const resultado = await pedir("servicios");

    expect(resultado.ok).toBeFalse();
    expect(resultado.estado).toBe(0);
    expect(resultado.mensaje).toContain("gateway");
    expect(await apiDisponible()).toBeFalse();
  });

  it("textoDelError y erroresPorCampo preparan los errores para el formulario", () => {
    const resultado = { ok: false, estado: 400, mensaje: "Hay datos inválidos en la solicitud", errores: { "cliente.rut": "El RUT es obligatorio" } };

    expect(textoDelError(resultado)).toBe("Hay datos inválidos en la solicitud: El RUT es obligatorio");
    expect(erroresPorCampo(resultado)).toEqual({ rut: "El RUT es obligatorio" });
    expect(textoDelError({ mensaje: "El correo ya está registrado.", errores: {} })).toBe("El correo ya está registrado.");
    expect(textoDelError({ mensaje: "Repetido", errores: { campo: "Repetido" } })).toBe("Repetido");
  });
});
