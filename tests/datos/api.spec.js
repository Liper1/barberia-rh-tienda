import { URL_API, pedir, leer, textoDelError, erroresPorCampo, apiDisponible } from "@/data/api";
import { obtenerProductos } from "@/data/productos";
import { crearApiFalsa, entrarComo } from "../mocks/apiFalsa";

describe("data/api.js (llamadas al backend)", () => {
  let db;

  beforeEach(() => {
    db = crearApiFalsa();
  });

  it("usa la URL base del backend Spring Boot", async () => {
    expect(URL_API).toBe("http://localhost:8080/api/v1/");

    await obtenerProductos();

    expect(window.fetch.calls.mostRecent().args[0]).toBe("http://localhost:8080/api/v1/productos");
  });

  it("sin sesión no manda el header Authorization", async () => {
    await obtenerProductos();

    expect(window.fetch.calls.mostRecent().args[1].headers.Authorization).toBeUndefined();
  });

  it("con sesión manda Authorization: Bearer <accessToken>", async () => {
    entrarComo(db, "admin@duoc.cl");
    const token = localStorage.getItem("accessToken");

    const resultado = await pedir("usuarios");

    expect(window.fetch.calls.mostRecent().args[1].headers.Authorization).toBe("Bearer " + token);
    expect(resultado.ok).toBeTrue();
    expect(resultado.datos.length).toBe(4);
  });

  it("propaga el estado y el mensaje del error que responde el backend (y leer devuelve null)", async () => {
    entrarComo(db, "vendedor@duoc.cl");

    const resultado = await pedir("productos", "POST", { nombre: "x" });

    expect(resultado.ok).toBeFalse();
    expect(resultado.estado).toBe(403);
    expect(resultado.mensaje).toBe("No tienes permiso para realizar esta acción.");
    expect(await leer("usuarios")).toBeNull();
  });

  it("sin sesión, un 401 se devuelve tal cual y no intenta renovar", async () => {
    const resultado = await pedir("boletas");

    expect(resultado.estado).toBe(401);
    expect(window.fetch.calls.count()).toBe(1);
  });

  it("una respuesta 204 sin cuerpo (DELETE) se lee como correcta sin romper el JSON", async () => {
    entrarComo(db, "admin@duoc.cl");

    const resultado = await pedir("boletas/2", "DELETE");

    expect(resultado.ok).toBeTrue();
    expect(resultado.estado).toBe(204);
    expect(resultado.datos).toBeNull();
  });

  it("si el servidor está apagado devuelve estado 0 con un mensaje claro", async () => {
    window.fetch.and.returnValue(Promise.reject(new TypeError("Failed to fetch")));

    const resultado = await pedir("productos");

    expect(resultado.ok).toBeFalse();
    expect(resultado.estado).toBe(0);
    expect(resultado.mensaje).toContain("backend");
    expect(await apiDisponible()).toBeFalse();
  });

  it("textoDelError y erroresPorCampo preparan los errores de validación para el formulario", () => {
    const resultado = {
      ok: false,
      estado: 400,
      mensaje: "Hay datos inválidos en la solicitud",
      errores: { "cliente.correo": "Solo se aceptan correos @duoc.cl, @profesor.duoc.cl o @gmail.com." },
    };

    expect(textoDelError(resultado)).toBe("Hay datos inválidos en la solicitud: Solo se aceptan correos @duoc.cl, @profesor.duoc.cl o @gmail.com.");
    expect(erroresPorCampo(resultado)).toEqual({ correo: "Solo se aceptan correos @duoc.cl, @profesor.duoc.cl o @gmail.com." });
    expect(textoDelError({ mensaje: "El correo ya está registrado.", errores: {} })).toBe("El correo ya está registrado.");
    const repetido = "Se pueden comprar hasta 99 unidades de cada servicio.";
    expect(textoDelError({ mensaje: repetido, errores: { items: repetido } })).toBe(repetido);
  });
});
