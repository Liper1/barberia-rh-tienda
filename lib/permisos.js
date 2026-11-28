const PERMISOS = {
  ADMIN: [
    "verPanel",
    "verDashboard",
    "verCitas",
    "cambiarEstadoCita",
    "verPagos",
    "verServicios",
    "editarServicios",
    "gestionarCategorias",
    "gestionarBarberos",
    "verClientes",
  ],
  BARBERO: ["verPanel", "verCitas", "verPagos", "verServicios"],
  CLIENTE: ["agendar", "verMisHoras"],
};

export const NOMBRE_ROL = {
  ADMIN: "Administrador",
  BARBERO: "Barbero",
  CLIENTE: "Cliente",
};

export function puede(sesion, accion) {
  if (!sesion || !PERMISOS[sesion.rol]) {
    return false;
  }
  return PERMISOS[sesion.rol].includes(accion);
}

export function inicioDelPanel(sesion) {
  return puede(sesion, "verDashboard") ? "/admin" : "/admin/citas";
}
