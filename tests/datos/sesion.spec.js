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
import { iniciarSesion, salir, rutaDeVuelta } from "@/data/auth";
import { obtenerCitas } from "@/data/citas";
import { navegacion, pedir } from "@/data/api";
import { crearApiFalsa, crearTokenFalso, URL_FALSA } from "../mocks/apiFalsa";

describe("data/sesion.js y data/auth.js (sesión con JWT en el navegador)", () => {
  let db;
  const cliente = { id: 3, nombre: "Matías", correo: "cliente@gmail.com", rol: "CLIENTE", clienteId: 1, barberoId: null };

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

    expect(leerPayload(vigente).rol).toBe("CLIENTE");
    expect(tokenVencido(vigente)).toBeFalse();
    expect(tokenVencido(vencido)).toBeTrue();
    expect(tokenVencido("no-es-un-jwt")).toBeTrue();
    expect(tokenVencido(null)).toBeTrue();
  });

  it("al renovar se guarda el par de tokens nuevo que devuelve el backend", async () => {
    guardarSesion({
      accessToken: crearTokenFalso(cliente, "access", -60),
      refreshToken: crearTokenFalso(cliente, "refresh", 3600),
      usuario: cliente,
    });
    const refreshViejo = obtenerRefreshToken();

    await obtenerCitas();

    const enviado = JSON.parse(window.fetch.calls.first().args[1].body).refreshToken;
    expect(enviado).toBe(refreshViejo);
    expect(obtenerRefreshToken()).not.toBe(refreshViejo);
    expect(leerPayload(obtenerRefreshToken()).uso).toBe("refresh");
  });

  it("si otra pestaña ya renovó, reintenta con el refreshToken nuevo de localStorage en vez de cerrar la sesión", async () => {
    guardarSesion({
      accessToken: crearTokenFalso(cliente, "access", -60),
      refreshToken: crearTokenFalso(cliente, "refresh", 3600, 0),
      usuario: cliente,
    });
    let primera = true;
    window.fetch.and.callFake(async (url, opciones) => {
      if (primera && url.endsWith("aut/refresh")) {
        primera = false;
        db.versionToken[3] = 1;
        localStorage.setItem("refreshToken", crearTokenFalso(cliente, "refresh", 3600, 1));
      }
      return db.responder(url, opciones);
    });

    const citas = await obtenerCitas();

    expect(urlsLlamadas()).toEqual(["aut/refresh", "aut/refresh", "citas"]);
    expect(citas.length).toBe(1);
    expect(obtenerSesion()).toEqual(cliente);
    expect(navegacion.irA).not.toHaveBeenCalled();
  });

  it("si el servidor no responde al renovar (red o 5xx), NO cierra la sesión y devuelve estado 0", async () => {
    guardarSesion({
      accessToken: crearTokenFalso(cliente, "access", -60),
      refreshToken: crearTokenFalso(cliente, "refresh", 3600),
      usuario: cliente,
    });
    db.refreshCaido = true;

    const resultado = await pedir("citas");

    expect(resultado.ok).toBeFalse();
    expect(resultado.estado).toBe(0);
    expect(obtenerSesion()).toEqual(cliente);
    expect(navegacion.irA).not.toHaveBeenCalled();

    window.fetch.and.returnValue(Promise.reject(new TypeError("Failed to fetch")));
    expect((await pedir("citas")).estado).toBe(0);
    expect(obtenerSesion()).toEqual(cliente);
  });

  it("salir() borra la sesión del navegador sin llamar al backend (no existe aut/logout)", async () => {
    await iniciarSesion("cliente@gmail.com", "cliente1");
    const llamadas = window.fetch.calls.count();

    await salir();

    expect(window.fetch.calls.count()).toBe(llamadas);
    expect(obtenerSesion()).toBeNull();
    expect(obtenerAccessToken()).toBeNull();
    expect(obtenerRefreshToken()).toBeNull();
  });

  it("rutaDeVuelta solo acepta rutas del mismo sitio", () => {
    expect(rutaDeVuelta("/pagar/5")).toBe("/pagar/5");
    expect(rutaDeVuelta("/agendar?servicio=1&barbero=2")).toBe("/agendar?servicio=1&barbero=2");
    expect(rutaDeVuelta("//evil.com")).toBeNull();
    expect(rutaDeVuelta("/\\evil.com")).toBeNull();
    expect(rutaDeVuelta("/\t/evil.com")).toBeNull();
    expect(rutaDeVuelta("https://evil.com/agendar")).toBeNull();
    expect(rutaDeVuelta("javascript:alert(1)")).toBeNull();
    expect(rutaDeVuelta("")).toBeNull();
    expect(rutaDeVuelta(null)).toBeNull();
  });

  it("rutaDeVuelta con ?volver= codificado (%5C y %09) tampoco sale del sitio", () => {
    expect(rutaDeVuelta(new URLSearchParams("volver=/%5Cevil.com").get("volver"))).toBeNull();
    expect(rutaDeVuelta(new URLSearchParams("volver=/%09/evil.com").get("volver"))).toBeNull();
    expect(rutaDeVuelta(new URLSearchParams("volver=%2Fagendar").get("volver"))).toBe("/agendar");
  });

  it("si el access token venció, primero lo renueva con aut/refresh y después hace la llamada", async () => {
    guardarSesion({
      accessToken: crearTokenFalso(cliente, "access", -60),
      refreshToken: crearTokenFalso(cliente, "refresh", 3600),
      usuario: cliente,
    });
    const vencido = obtenerAccessToken();

    const citas = await obtenerCitas();

    expect(urlsLlamadas()).toEqual(["aut/refresh", "citas"]);
    expect(obtenerAccessToken()).not.toBe(vencido);
    expect(tokenVencido(obtenerAccessToken())).toBeFalse();
    expect(citas.length).toBe(1);
    expect(navegacion.irA).not.toHaveBeenCalled();
  });

  it("si el backend responde 401, renueva el token UNA vez y repite la llamada", async () => {
    guardarSesion({
      accessToken: crearTokenFalso(cliente, "refresh", 900),
      refreshToken: crearTokenFalso(cliente, "refresh", 3600),
      usuario: cliente,
    });

    const citas = await obtenerCitas();

    expect(urlsLlamadas()).toEqual(["citas", "aut/refresh", "citas"]);
    expect(citas.length).toBe(1);
  });

  it("si el backend rechaza el refresh (401), cierra la sesión y manda a /login?volver=<página actual>", async () => {
    guardarSesion({
      accessToken: crearTokenFalso(cliente, "access", -60),
      refreshToken: crearTokenFalso(cliente, "refresh", 3600),
      usuario: cliente,
    });
    db.rechazarRefresh = true;

    const citas = await obtenerCitas();

    expect(citas).toEqual([]);
    expect(urlsLlamadas()).toEqual(["aut/refresh"]);
    expect(obtenerSesion()).toBeNull();
    const destino = "/login?volver=" + encodeURIComponent(window.location.pathname + window.location.search);
    expect(navegacion.irA).toHaveBeenCalledWith(destino);
  });

  it("guarda el clienteId y el barberoId que vienen en el login", async () => {
    await iniciarSesion("barbero@duoc.cl", "barbero1");

    expect(obtenerSesion()).toEqual({ id: 2, nombre: "Pedro", correo: "barbero@duoc.cl", rol: "BARBERO", clienteId: null, barberoId: 1 });
  });

  it("si el backend no manda refreshToken, la sesión dura lo que dura el accessToken", () => {
    guardarSesion({ accessToken: crearTokenFalso(cliente, "access", 900), usuario: cliente });
    expect(obtenerSesion()).toEqual(cliente);
    expect(obtenerRefreshToken()).toBeNull();

    guardarSesion({ accessToken: crearTokenFalso(cliente, "access", -60), usuario: cliente });
    expect(obtenerSesion()).toBeNull();
  });

  it("al panel solo entran ADMIN y BARBERO", () => {
    expect(puedeEntrarAlPanel({ rol: "ADMIN" })).toBeTrue();
    expect(puedeEntrarAlPanel({ rol: "BARBERO" })).toBeTrue();
    expect(puedeEntrarAlPanel({ rol: "CLIENTE" })).toBeFalse();
    expect(puedeEntrarAlPanel(null)).toBeFalse();
  });
});
