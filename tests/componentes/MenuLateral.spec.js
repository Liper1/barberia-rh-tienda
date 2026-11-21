import { render, screen } from "@testing-library/react";
import MenuLateral from "@/components/admin/MenuLateral";

describe("MenuLateral (enlaces según el rol)", () => {
  function textosDelMenu() {
    const textos = [];
    screen.getAllByRole("listitem").forEach((item) => {
      textos.push(item.textContent);
    });
    return textos;
  }

  it("el administrador ve todas las secciones del panel", () => {
    render(<MenuLateral sesion={{ id: 1, nombre: "Felipe", tipo: "Administrador" }} />);

    expect(textosDelMenu()).toEqual(["Dashboard", "Órdenes", "Servicios", "Categorías", "Usuarios", "Reportes", "Perfil"]);
  });

  it("el vendedor solo ve Órdenes y Servicios", () => {
    render(<MenuLateral sesion={{ id: 2, nombre: "Camila", tipo: "Vendedor" }} />);

    expect(textosDelMenu()).toEqual(["Órdenes", "Servicios"]);
  });
});
