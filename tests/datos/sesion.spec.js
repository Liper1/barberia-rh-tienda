import {
  guardarSesion,
  obtenerSesion,
  cerrarSesion,
  obtenerAccessToken,
  obtenerRefreshToken,
  tokenVencido,
  leerPayload,
  puedeEntrarAlPanel,
} from "@/data/sesion";
import { iniciarSesion } from "@/data/auth";
import { obtenerOrdenes } from "@/data/ordenes";
import { navegacion } from "@/data/api";
import { crearApiFalsa, crearTokenFalso, URL_FALSA } from "../mocks/apiFalsa";

describe("data/sesion.js y data/auth.js (sesión con JWT en el navegador)", () => {
  let db;
  const cliente = { id: 3, nombre: "Matías", apellidos: "González Rojas", correo: "cliente@gmail.com", tipo: "Cliente" };

  function urlsLlamadas() {
    const urls = [];
    window.fetch.calls.all().forEach((llamada) => {
      urls.push(llamada.args[0].replace(URL_FALSA, ""));
    });
    return urls;
  }

  beforeEach(() => {
    db = crearApiFalsa();
    spyOn(navegacion, "irA");
  });

  it("iniciarSesion guarda los dos tokens y los datos del usuario, pero nunca la clave", async () => {
    const resultado = await iniciarSesion("cliente@gmail.com", "cliente1");

    expect(resultado.ok).toBeTrue();
    expect(obtenerSesion()).toEqual(cliente);
    expect(obtenerAccessToken()).toBe(resultado.datos.accessToken);
    expect(obtenerRefreshToken()).toBe(resultado.datos.refreshToken);
    for (let i = 0; i < localStorage.length; i++) {
      expect(localStorage.getItem(localStorage.key(i))).not.toContain("cliente1");
    }
  });

  it("con la clave mala devuelve el 401 y el mensaje del backend, y no guarda nada", async () => {
    const resultado = await iniciarSesion("cliente@gmail.com", "mala");

    expect(resultado.ok).toBeFalse();
    expect(resultado.estado).toBe(401);
    expect(resultado.mensaje).toBe("Correo o contraseña incorrectos.");
    expect(obtenerSesion()).toBeNull();
  });

  it("al recargar la página la sesión se restaura desde localStorage", () => {
    // Lo que dejó guardado una visita anterior
    localStorage.setItem("accessToken", crearTokenFalso(cliente, "access", 900));
    localStorage.setItem("refreshToken", crearTokenFalso(cliente, "refresh", 3600));
    localStorage.setItem("usuario", JSON.stringify(cliente));

    expect(obtenerSesion()).toEqual(cliente);
  });

  it("si el refresh token ya venció, la sesión no se restaura y se borra", () => {
    localStorage.setItem("accessToken", crearTokenFalso(cliente, "access", -60));
    localStorage.setItem("refreshToken", crearTokenFalso(cliente, "refresh", -60));
    localStorage.setItem("usuario", JSON.stringify(cliente));

    expect(obtenerSesion()).toBeNull();
    expect(localStorage.getItem("refreshToken")).toBeNull();
  });

  it("cerrarSesion borra todo y avisa a la barra con el evento cambio-sesion", async () => {
    await iniciarSesion("admin@duoc.cl", "admin123");
    spyOn(window, "dispatchEvent");

    cerrarSesion();

    expect(obtenerSesion()).toBeNull();
    expect(obtenerAccessToken()).toBeNull();
    expect(obtenerRefreshToken()).toBeNull();
    expect(localStorage.getItem("usuario")).toBeNull();
    expect(window.dispatchEvent.calls.mostRecent().args[0].type).toBe("cambio-sesion");
  });

  it("leerPayload decodifica el JWT y tokenVencido revisa el exp", () => {
    const vigente = crearTokenFalso(cliente, "access", 900);
    const vencido = crearTokenFalso(cliente, "access", -1);

    expect(leerPayload(vigente).tipo).toBe("Cliente");
    expect(tokenVencido(vigente)).toBeFalse();
    expect(tokenVencido(vencido)).toBeTrue();
    expect(tokenVencido("no-es-un-jwt")).toBeTrue();
    expect(tokenVencido(null)).toBeTrue();
  });

  it("si el access token venció, primero lo renueva con auth/refresh y después hace la llamada", async () => {
    guardarSesion({
      accessToken: crearTokenFalso(cliente, "access", -60),
      refreshToken: crearTokenFalso(cliente, "refresh", 3600),
      usuario: cliente,
    });
    const vencido = obtenerAccessToken();

    const ordenes = await obtenerOrdenes();

    expect(urlsLlamadas()).toEqual(["auth/refresh", "boletas"]);
    expect(obtenerAccessToken()).not.toBe(vencido);
    expect(tokenVencido(obtenerAccessToken())).toBeFalse();
    expect(ordenes.length).toBe(1);
    expect(navegacion.irA).not.toHaveBeenCalled();
  });

  it("si el backend responde 401, renueva el token UNA vez y repite la llamada", async () => {
    // Un token que en el navegador parece vigente, pero el backend lo rechaza (no es de tipo access)
    guardarSesion({
      accessToken: crearTokenFalso(cliente, "refresh", 900),
      refreshToken: crearTokenFalso(cliente, "refresh", 3600),
      usuario: cliente,
    });

    const ordenes = await obtenerOrdenes();

    expect(urlsLlamadas()).toEqual(["boletas", "auth/refresh", "boletas"]);
    expect(ordenes.length).toBe(1);
  });

  it("si el refresh también falla, cierra la sesión y manda a /login", async () => {
    guardarSesion({
      accessToken: crearTokenFalso(cliente, "access", -60),
      refreshToken: crearTokenFalso(cliente, "refresh", 3600),
      usuario: cliente,
    });
    db.rechazarRefresh = true;

    const ordenes = await obtenerOrdenes();

    expect(ordenes).toEqual([]);
    expect(urlsLlamadas()).toEqual(["auth/refresh"]);
    expect(obtenerSesion()).toBeNull();
    expect(navegacion.irA).toHaveBeenCalledWith("/login");
  });

  it("al panel solo entran Administrador y Vendedor", () => {
    expect(puedeEntrarAlPanel({ tipo: "Administrador" })).toBeTrue();
    expect(puedeEntrarAlPanel({ tipo: "Vendedor" })).toBeTrue();
    expect(puedeEntrarAlPanel({ tipo: "Cliente" })).toBeFalse();
    expect(puedeEntrarAlPanel(null)).toBeFalse();
  });
});
