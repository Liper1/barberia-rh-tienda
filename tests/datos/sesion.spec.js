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
import { obtenerOrdenes } from "@/data/ordenes";
import { navegacion, pedir } from "@/data/api";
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

  it("el refresh rota: se guarda el refreshToken NUEVO que devuelve el backend", async () => {
    guardarSesion({
      accessToken: crearTokenFalso(cliente, "access", -60),
      refreshToken: crearTokenFalso(cliente, "refresh", 3600),
      usuario: cliente,
    });
    const refreshViejo = obtenerRefreshToken();

    await obtenerOrdenes();

    const enviado = JSON.parse(window.fetch.calls.first().args[1].body).refreshToken;
    expect(enviado).toBe(refreshViejo);
    expect(obtenerRefreshToken()).not.toBe(refreshViejo);
    expect(leerPayload(obtenerRefreshToken()).ver).toBe(1);
  });

  it("si otra pestaña ya renovó, reintenta con el refreshToken nuevo de localStorage en vez de cerrar la sesión", async () => {
    guardarSesion({
      accessToken: crearTokenFalso(cliente, "access", -60),
      refreshToken: crearTokenFalso(cliente, "refresh", 3600, 0),
      usuario: cliente,
    });
    // Justo cuando esta pestaña pide el refresh, la otra ya lo había rotado y guardado el suyo
    let primera = true;
    window.fetch.and.callFake(async (url, opciones) => {
      if (primera && url.endsWith("auth/refresh")) {
        primera = false;
        db.versionToken[3] = 1;
        localStorage.setItem("refreshToken", crearTokenFalso(cliente, "refresh", 3600, 1));
      }
      return db.responder(url, opciones);
    });

    const ordenes = await obtenerOrdenes();

    expect(urlsLlamadas()).toEqual(["auth/refresh", "auth/refresh", "boletas"]);
    expect(ordenes.length).toBe(1);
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

    const resultado = await pedir("boletas");

    expect(resultado.ok).toBeFalse();
    expect(resultado.estado).toBe(0);
    expect(obtenerSesion()).toEqual(cliente);
    expect(navegacion.irA).not.toHaveBeenCalled();

    window.fetch.and.returnValue(Promise.reject(new TypeError("Failed to fetch")));
    expect((await pedir("boletas")).estado).toBe(0);
    expect(obtenerSesion()).toEqual(cliente);
  });

  it("salir() llama a auth/logout con el token y después borra la sesión", async () => {
    await iniciarSesion("cliente@gmail.com", "cliente1");
    const token = obtenerAccessToken();

    await salir();

    const llamada = window.fetch.calls.mostRecent().args;
    expect(llamada[0]).toBe(URL_FALSA + "auth/logout");
    expect(llamada[1].method).toBe("POST");
    expect(llamada[1].headers.Authorization).toBe("Bearer " + token);
    expect(obtenerSesion()).toBeNull();
    expect(obtenerAccessToken()).toBeNull();
  });

  it("salir() borra la sesión aunque el backend no responda", async () => {
    await iniciarSesion("cliente@gmail.com", "cliente1");
    window.fetch.and.returnValue(Promise.reject(new TypeError("Failed to fetch")));

    await salir();

    expect(obtenerSesion()).toBeNull();
    expect(navegacion.irA).not.toHaveBeenCalled();
  });

  it("rutaDeVuelta solo acepta rutas del mismo sitio", () => {
    expect(rutaDeVuelta("/checkout")).toBe("/checkout");
    expect(rutaDeVuelta("/admin/ordenes?estado=Pagada")).toBe("/admin/ordenes?estado=Pagada");
    expect(rutaDeVuelta("//evil.com")).toBeNull();
    expect(rutaDeVuelta("/\\evil.com")).toBeNull();
    expect(rutaDeVuelta("/\t/evil.com")).toBeNull();
    expect(rutaDeVuelta("https://evil.com/checkout")).toBeNull();
    expect(rutaDeVuelta("javascript:alert(1)")).toBeNull();
    expect(rutaDeVuelta("")).toBeNull();
    expect(rutaDeVuelta(null)).toBeNull();
  });

  it("rutaDeVuelta con ?volver= codificado (%5C y %09) tampoco sale del sitio", () => {
    expect(rutaDeVuelta(new URLSearchParams("volver=/%5Cevil.com").get("volver"))).toBeNull();
    expect(rutaDeVuelta(new URLSearchParams("volver=/%09/evil.com").get("volver"))).toBeNull();
    expect(rutaDeVuelta(new URLSearchParams("volver=%2Fcheckout").get("volver"))).toBe("/checkout");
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

  it("si el backend rechaza el refresh (401), cierra la sesión y manda a /login?volver=<página actual>", async () => {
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
    const destino = "/login?volver=" + encodeURIComponent(window.location.pathname + window.location.search);
    expect(navegacion.irA).toHaveBeenCalledWith(destino);
  });

  it("al panel solo entran Administrador y Vendedor", () => {
    expect(puedeEntrarAlPanel({ tipo: "Administrador" })).toBeTrue();
    expect(puedeEntrarAlPanel({ tipo: "Vendedor" })).toBeTrue();
    expect(puedeEntrarAlPanel({ tipo: "Cliente" })).toBeFalse();
    expect(puedeEntrarAlPanel(null)).toBeFalse();
  });
});
