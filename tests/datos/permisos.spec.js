import { puede, inicioDelPanel } from "@/lib/permisos";

describe("lib/permisos.js (qué ve cada rol)", () => {
  const admin = { id: 1, tipo: "Administrador" };
  const vendedor = { id: 2, tipo: "Vendedor" };
  const cliente = { id: 3, tipo: "Cliente" };

  it("el Administrador puede todo", () => {
    const acciones = ["verPanel", "verDashboard", "verPerfil", "verOrdenes", "cambiarEstadoOrden", "verProductos", "editarProductos",
      "verCriticos", "verReportes", "gestionarCategorias", "gestionarUsuarios", "comprar"];
    acciones.forEach((accion) => {
      expect(puede(admin, accion)).withContext(accion).toBeTrue();
    });
    expect(inicioDelPanel(admin)).toBe("/admin");
  });

  it("el Vendedor solo ve órdenes y servicios (lista y detalle)", () => {
    expect(puede(vendedor, "verPanel")).toBeTrue();
    expect(puede(vendedor, "verOrdenes")).toBeTrue();
    expect(puede(vendedor, "verProductos")).toBeTrue();

    const prohibidas = ["verDashboard", "verPerfil", "cambiarEstadoOrden", "editarProductos", "verCriticos", "verReportes",
      "gestionarCategorias", "gestionarUsuarios", "comprar"];
    prohibidas.forEach((accion) => {
      expect(puede(vendedor, accion)).withContext(accion).toBeFalse();
    });
    expect(inicioDelPanel(vendedor)).toBe("/admin/ordenes");
  });

  it("el Cliente solo compra en la tienda y no entra al panel", () => {
    expect(puede(cliente, "comprar")).toBeTrue();
    expect(puede(cliente, "verPanel")).toBeFalse();
    expect(puede(cliente, "verOrdenes")).toBeFalse();
  });

  it("sin sesión o con un tipo desconocido no se puede nada", () => {
    expect(puede(null, "comprar")).toBeFalse();
    expect(puede({ tipo: "Hacker" }, "verPanel")).toBeFalse();
    expect(puede(admin, "accionQueNoExiste")).toBeFalse();
  });
});
