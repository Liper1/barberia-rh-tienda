// Permisos por tipo de usuario, en un solo lugar.
// Esta tabla solo decide qué se MUESTRA en la vista (menú, botones y páginas).
// No es la única barrera: el backend vuelve a revisar el rol del token en cada
// petición y responde 403 si no alcanza.
const PERMISOS = {
  Administrador: [
    "verPanel",
    "verDashboard",
    "verPerfil",
    "verOrdenes",
    "cambiarEstadoOrden",
    "verProductos",
    "editarProductos",
    "verCriticos",
    "verReportes",
    "gestionarCategorias",
    "gestionarUsuarios",
    "comprar",
  ],
  // El vendedor solo ve la lista y el detalle de servicios y de órdenes
  Vendedor: ["verPanel", "verOrdenes", "verProductos"],
  // El cliente solo usa la tienda
  Cliente: ["comprar"],
};

export function puede(sesion, accion) {
  if (!sesion || !PERMISOS[sesion.tipo]) {
    return false;
  }
  return PERMISOS[sesion.tipo].includes(accion);
}

// Primera página del panel según el rol (el vendedor no tiene dashboard)
export function inicioDelPanel(sesion) {
  return puede(sesion, "verDashboard") ? "/admin" : "/admin/ordenes";
}
