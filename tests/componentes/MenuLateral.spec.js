import { render, screen } from "@testing-library/react";
import MenuLateral from "@/components/admin/MenuLateral";

describe("MenuLateral (enlaces según el rol)", () => {
  function textosDelMenu() {
    return screen.getAllByRole("listitem").map((item) => item.textContent);
  }

  it("el administrador ve todas las secciones del panel", () => {
    render(<MenuLateral sesion={{ id: 1, nombre: "Felipe", rol: "ADMIN" }} />);

    expect(textosDelMenu()).toEqual(["Dashboard", "Citas", "Pagos", "Servicios", "Categorías", "Barberos", "Clientes"]);
    expect(screen.getByText("Felipe (Administrador)")).toBeTruthy();
  });

  it("el barbero solo ve Citas, Pagos y Servicios", () => {
    render(<MenuLateral sesion={{ id: 2, nombre: "Pedro", rol: "BARBERO", barberoId: 1 }} />);

    expect(textosDelMenu()).toEqual(["Citas", "Pagos", "Servicios"]);
  });
});
