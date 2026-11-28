import { puede, inicioDelPanel } from "@/lib/permisos";

describe("lib/permisos.js (qué ve cada rol)", () => {
  const admin = { id: 1, rol: "ADMIN" };
  const barbero = { id: 2, rol: "BARBERO", barberoId: 1 };
  const cliente = { id: 3, rol: "CLIENTE", clienteId: 1 };

  it("el ADMIN puede todo el panel", () => {
    const acciones = ["verPanel", "verDashboard", "verCitas", "cambiarEstadoCita", "verPagos", "verServicios", "editarServicios",
      "gestionarCategorias", "gestionarBarberos", "verClientes"];
    acciones.forEach((accion) => {
      expect(puede(admin, accion)).withContext(accion).toBeTrue();
    });
    expect(inicioDelPanel(admin)).toBe("/admin");
  });

  it("el BARBERO solo ve citas, pagos y servicios, sin editar", () => {
    ["verPanel", "verCitas", "verPagos", "verServicios"].forEach((accion) => {
      expect(puede(barbero, accion)).withContext(accion).toBeTrue();
    });
    ["verDashboard", "cambiarEstadoCita", "editarServicios", "gestionarCategorias", "gestionarBarberos", "verClientes", "agendar"].forEach((accion) => {
      expect(puede(barbero, accion)).withContext(accion).toBeFalse();
    });
    expect(inicioDelPanel(barbero)).toBe("/admin/citas");
  });

  it("el CLIENTE agenda y ve sus horas, pero no entra al panel", () => {
    expect(puede(cliente, "agendar")).toBeTrue();
    expect(puede(cliente, "verMisHoras")).toBeTrue();
    expect(puede(cliente, "verPanel")).toBeFalse();
    expect(puede(cliente, "verCitas")).toBeFalse();
  });

  it("sin sesión o con un rol desconocido no se puede nada", () => {
    expect(puede(null, "agendar")).toBeFalse();
    expect(puede({ rol: "VENDEDOR" }, "verPanel")).toBeFalse();
    expect(puede(admin, "accionQueNoExiste")).toBeFalse();
  });
});
