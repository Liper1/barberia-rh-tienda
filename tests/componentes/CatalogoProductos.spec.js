import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import CatalogoProductos from "@/components/tienda/CatalogoProductos";
import { crearApiFalsa } from "../mocks/apiFalsa";

describe("CatalogoProductos (estado y carga desde la API)", () => {
  beforeEach(() => {
    crearApiFalsa();
  });

  it("carga los 7 servicios con fetch al aparecer", async () => {
    render(<CatalogoProductos busquedaInicial="" />);

    const titulos = await screen.findAllByRole("heading", { level: 3 });
    expect(titulos.length).toBe(7);
    expect(window.fetch).toHaveBeenCalledWith("http://localhost:8080/api/v1/productos", jasmine.any(Object));
  });

  it("al escribir en el buscador cambia el estado y se filtra la lista", async () => {
    render(<CatalogoProductos busquedaInicial="" />);
    await screen.findAllByRole("heading", { level: 3 });

    fireEvent.change(screen.getByPlaceholderText("Buscar servicio..."), { target: { value: "barba" } });

    const titulos = screen.getAllByRole("heading", { level: 3 });
    expect(titulos.length).toBe(2);
    titulos.forEach((titulo) => {
      expect(titulo.textContent.toLowerCase()).toContain("barba");
    });
  });

  it("usa la búsqueda que recibe por props (viene de /productos?buscar=navaja)", async () => {
    render(<CatalogoProductos busquedaInicial="navaja" />);

    const titulos = await screen.findAllByRole("heading", { level: 3 });
    expect(screen.getByPlaceholderText("Buscar servicio...").value).toBe("navaja");
    expect(titulos.length).toBe(1);
  });

  it("al añadir al carrito se guarda en el localStorage del navegador", async () => {
    render(<CatalogoProductos busquedaInicial="" />);
    const botones = await screen.findAllByRole("button", { name: "Añadir al carrito" });

    fireEvent.click(botones[0]);

    await waitFor(() => {
      if (localStorage.getItem("carrito") === null) {
        throw new Error("Todavía no se guarda el carrito");
      }
    });
    expect(JSON.parse(localStorage.getItem("carrito"))[0].nombre).toBe("Corte de cabello");
  });

  it("si la API no responde bien, muestra la lista vacía sin romperse", async () => {
    window.fetch.and.returnValue(Promise.resolve({ ok: false, status: 500, text: async () => "" }));
    render(<CatalogoProductos busquedaInicial="" />);

    expect(await screen.findByText("No hay resultados para la búsqueda.")).toBeTruthy();
  });
});
