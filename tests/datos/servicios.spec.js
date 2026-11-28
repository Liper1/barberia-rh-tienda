import { imagenDeServicio, agruparPorCategoria, obtenerServiciosActivos, crearServicio, IMAGEN_POR_DEFECTO } from "@/data/servicios";
import { crearApiFalsa, entrarComo } from "../mocks/apiFalsa";

describe("data/servicios.js (catálogo)", () => {
  let db;

  beforeEach(() => {
    db = crearApiFalsa();
  });

  it("imagenDeServicio busca la foto por el nombre y usa una por defecto", () => {
    expect(imagenDeServicio("Corte degradado")).toBe("/img/servicios/degradado.jpg");
    expect(imagenDeServicio("Corte + barba")).toBe("/img/servicios/corte-barba.jpg");
    expect(imagenDeServicio("Arreglo de barba")).toBe("/img/servicios/arreglo-barba.jpg");
    expect(imagenDeServicio("Toalla caliente y limpieza facial")).toBe("/img/servicios/toalla-caliente.jpg");
    expect(imagenDeServicio("Masaje capilar")).toBe(IMAGEN_POR_DEFECTO);
    expect(imagenDeServicio(null)).toBe(IMAGEN_POR_DEFECTO);
  });

  it("agruparPorCategoria respeta el orden y junta los servicios de cada categoría", async () => {
    const grupos = agruparPorCategoria(await obtenerServiciosActivos());

    expect(grupos.map((g) => g.nombre)).toEqual(["Cortes", "Barba"]);
    expect(grupos[0].servicios.length).toBe(2);
  });

  it("crearServicio manda la categoría como objeto con id y los números como números", async () => {
    entrarComo(db, "admin@duoc.cl");

    const resultado = await crearServicio({ nombre: " Masaje ", descripcion: "", duracion: "20", precio: "5000", categoriaId: "3", activo: true });

    expect(JSON.parse(window.fetch.calls.mostRecent().args[1].body)).toEqual({
      nombre: "Masaje",
      descripcion: "",
      duracion: 20,
      precio: 5000,
      activo: true,
      categoria: { id: 3 },
    });
    expect(resultado.ok).toBeTrue();
    expect(resultado.datos.categoria.nombre).toBe("Tratamientos");
  });
});
