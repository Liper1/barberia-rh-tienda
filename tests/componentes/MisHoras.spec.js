import { render, screen } from "@testing-library/react";
import MisHoras from "@/components/tienda/MisHoras";
import TarjetaServicio from "@/components/tienda/TarjetaServicio";
import { crearCita } from "@/data/citas";
import { crearApiFalsa, entrarComo } from "../mocks/apiFalsa";

describe("MisHoras y TarjetaServicio", () => {
  let db;

  beforeEach(() => {
    db = crearApiFalsa();
  });

  it("muestra las citas del cliente con su estado, su pago y el botón Pagar si quedó pendiente", async () => {
    entrarComo(db, "cliente@gmail.com");
    const nueva = await crearCita({ servicioId: 3, barberoId: 1, fecha: "2030-01-08", hora: "09:00" });
    render(<MisHoras />);

    expect(await screen.findByText("Arreglo de barba")).toBeTruthy();
    expect(screen.getByText("Corte de cabello")).toBeTruthy();
    expect(screen.getByText("Confirmada")).toBeTruthy();
    expect(screen.getByText("Pagado")).toBeTruthy();
    expect(screen.getByText("Sin pago")).toBeTruthy();
    const pagar = screen.getAllByRole("link", { name: "Pagar" });
    expect(pagar.length).toBe(1);
    expect(pagar[0].getAttribute("href")).toBe("/pagar/" + nueva.datos.id);
  });

  it("TarjetaServicio muestra precio, foto por nombre y el botón Agendar con el servicio", () => {
    render(<TarjetaServicio servicio={{ id: 2, nombre: "Corte degradado", duracion: 45, precio: 8000, categoria: { id: 1, nombre: "Cortes" } }} />);

    expect(screen.getByText("$8.000")).toBeTruthy();
    expect(screen.getByAltText("Corte degradado").getAttribute("src")).toBe("/img/servicios/degradado.jpg");
    expect(screen.getByRole("link", { name: "Agendar" }).getAttribute("href")).toBe("/agendar?servicio=2");
  });
});
