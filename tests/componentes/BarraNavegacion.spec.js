import { render, screen, fireEvent, act } from "@testing-library/react";
import BarraNavegacion from "@/components/tienda/BarraNavegacion";
import { cerrarSesion } from "@/data/sesion";
import { crearApiFalsa, entrarComo } from "../mocks/apiFalsa";

describe("BarraNavegacion (menú y sesión)", () => {
  let db;

  beforeEach(() => {
    db = crearApiFalsa();
  });

  it("el botón de menú abre y cierra el menú en celular", () => {
    render(<BarraNavegacion />);
    const boton = screen.getByRole("button", { name: "Abrir menú" });

    fireEvent.click(boton);
    expect(boton.getAttribute("aria-expanded")).toBe("true");

    fireEvent.click(boton);
    expect(boton.getAttribute("aria-expanded")).toBe("false");
  });

  it("sin sesión muestra Agendar hora, Iniciar sesión y Crear cuenta", async () => {
    render(<BarraNavegacion />);

    expect((await screen.findByRole("link", { name: "Agendar hora" })).getAttribute("href")).toBe("/agendar");
    expect(screen.getByRole("link", { name: "Iniciar sesión" })).toBeTruthy();
    expect(screen.queryByRole("link", { name: "Mis horas" })).toBeNull();
  });

  it("el administrador ve el enlace al panel y no ve Mis horas ni Agendar", async () => {
    entrarComo(db, "admin@duoc.cl");
    render(<BarraNavegacion />);

    expect(await screen.findByText("Hola, Felipe")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Panel" }).getAttribute("href")).toBe("/admin");
    expect(screen.queryByRole("link", { name: "Mis horas" })).toBeNull();
    expect(screen.queryByRole("link", { name: "Agendar hora" })).toBeNull();
  });

  it("el barbero entra al panel por sus citas", async () => {
    entrarComo(db, "barbero@duoc.cl");
    render(<BarraNavegacion />);

    expect(await screen.findByText("Hola, Pedro")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Panel" }).getAttribute("href")).toBe("/admin/citas");
  });

  it("el cliente ve Mis horas y no el panel", async () => {
    entrarComo(db, "cliente@gmail.com");
    render(<BarraNavegacion />);

    expect(await screen.findByText("Hola, Matías")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Mis horas" })).toBeTruthy();
    expect(screen.queryByRole("link", { name: "Panel" })).toBeNull();
  });

  it("al cerrar sesión desde otra parte se actualiza con el evento cambio-sesion", async () => {
    entrarComo(db, "cliente@gmail.com");
    render(<BarraNavegacion />);
    await screen.findByText("Hola, Matías");

    await act(async () => {
      cerrarSesion();
    });

    expect(await screen.findByRole("link", { name: "Iniciar sesión" })).toBeTruthy();
  });

  it("avisa si el gateway no responde", async () => {
    window.fetch.and.returnValue(Promise.reject(new TypeError("Failed to fetch")));
    render(<BarraNavegacion />);

    expect((await screen.findByRole("alert")).textContent).toContain("gateway");
  });
});
