import { obtenerUsuarios, obtenerUsuarioPorId, crearUsuario, actualizarUsuario, eliminarUsuario } from "@/data/usuarios";
import { obtenerCategorias, crearCategoria, actualizarCategoria, eliminarCategoria, obtenerCategoriaPorId } from "@/data/categorias";
import { registrarCliente } from "@/data/auth";
import { crearApiFalsa, entrarComo } from "../mocks/apiFalsa";

describe("data/usuarios.js, data/categorias.js y registro", () => {
  let db;
  const pedro = { run: "177777773", nombre: "Pedro", apellidos: "Soto", correo: "pedro@gmail.com", clave: "pedro1", tipo: "Cliente", fechaNacimiento: null, region: "Biobío", comuna: "Concepción", direccion: "Calle 1" };

  beforeEach(() => {
    db = crearApiFalsa();
  });

  it("CRUD de usuarios como administrador: crea, edita con PUT y elimina; nunca vuelve la clave", async () => {
    entrarComo(db, "admin@duoc.cl");

    const creado = await crearUsuario(pedro);
    expect(creado.ok).toBeTrue();
    expect(creado.datos.clave).toBeUndefined();

    const editado = await actualizarUsuario(creado.datos.id, { ...pedro, nombre: "Pedro Pablo", clave: "" });
    expect(window.fetch.calls.mostRecent().args[1].method).toBe("PUT");
    expect(editado.datos.nombre).toBe("Pedro Pablo");

    expect((await eliminarUsuario(creado.datos.id)).ok).toBeTrue();
    expect((await obtenerUsuarios()).length).toBe(4);
  });

  it("propaga el 409 cuando el administrador intenta cambiar su propio tipo", async () => {
    const admin = entrarComo(db, "admin@duoc.cl");

    const resultado = await actualizarUsuario(admin.id, { ...admin, tipo: "Cliente", clave: "" });

    expect(resultado.estado).toBe(409);
    expect(resultado.mensaje).toBe("No puedes cambiar tu propio tipo de usuario.");
  });

  it("un cliente puede ver su perfil pero no la lista ni el perfil de otro", async () => {
    entrarComo(db, "cliente@gmail.com");

    expect((await obtenerUsuarioPorId(3)).correo).toBe("cliente@gmail.com");
    expect(await obtenerUsuarioPorId(4)).toBeNull();
    expect(await obtenerUsuarios()).toEqual([]);
  });

  it("registrarCliente crea la cuenta sin sesión y devuelve el 409 si el correo ya existe", async () => {
    const creado = await registrarCliente(pedro);
    expect(creado.estado).toBe(201);
    expect(creado.datos.tipo).toBe("Cliente");

    const repetido = await registrarCliente(pedro);
    expect(repetido.estado).toBe(409);
    expect(repetido.mensaje).toBe("El correo pedro@gmail.com ya está registrado.");
  });

  it("CRUD de categorías: crea, renombra con PUT y elimina", async () => {
    entrarComo(db, "admin@duoc.cl");

    const nueva = await crearCategoria({ nombre: "Niños", descripcion: "Cortes para niños", imagen: "/img/servicios/corte.jpg" });
    expect((await obtenerCategorias()).length).toBe(4);

    const renombrada = await actualizarCategoria(nueva.datos.id, { nombre: "Niños y jóvenes", descripcion: "Cortes para niños", imagen: "/img/servicios/corte.jpg" });
    expect(renombrada.datos.nombre).toBe("Niños y jóvenes");

    expect((await eliminarCategoria(nueva.datos.id)).ok).toBeTrue();
    expect(await obtenerCategoriaPorId(nueva.datos.id)).toBeNull();
  });
});
