import { pedir, leer, leerLista } from "./api";

const IMAGENES = [
  { clave: "degradado", ruta: "/img/servicios/degradado.jpg" },
  { clave: "corte + barba", ruta: "/img/servicios/corte-barba.jpg" },
  { clave: "corte y barba", ruta: "/img/servicios/corte-barba.jpg" },
  { clave: "afeitado", ruta: "/img/servicios/afeitado.jpg" },
  { clave: "perfilado", ruta: "/img/servicios/perfilado.jpg" },
  { clave: "toalla", ruta: "/img/servicios/toalla-caliente.jpg" },
  { clave: "barba", ruta: "/img/servicios/arreglo-barba.jpg" },
  { clave: "corte", ruta: "/img/servicios/corte.jpg" },
];

export const IMAGEN_POR_DEFECTO = "/img/servicios/corte.jpg";

export function imagenDeServicio(nombre) {
  const texto = String(nombre || "").toLowerCase();
  for (const imagen of IMAGENES) {
    if (texto.includes(imagen.clave)) {
      return imagen.ruta;
    }
  }
  return IMAGEN_POR_DEFECTO;
}

export function nombreCategoria(servicio) {
  return servicio.categoria && servicio.categoria.nombre ? servicio.categoria.nombre : "Otros";
}

export function agruparPorCategoria(servicios) {
  const grupos = [];
  servicios.forEach((servicio) => {
    const nombre = nombreCategoria(servicio);
    let grupo = grupos.find((g) => g.nombre === nombre);
    if (!grupo) {
      grupo = { nombre: nombre, servicios: [] };
      grupos.push(grupo);
    }
    grupo.servicios.push(servicio);
  });
  return grupos;
}

export async function obtenerServicios() {
  return await leerLista("servicios");
}

export async function obtenerServiciosActivos() {
  return await leerLista("servicios/activos");
}

export async function obtenerServicio(id) {
  return await leer("servicios/" + id);
}

function cuerpoServicio(datos) {
  return {
    nombre: datos.nombre.trim(),
    descripcion: (datos.descripcion || "").trim(),
    duracion: Number(datos.duracion),
    precio: Number(datos.precio),
    activo: datos.activo !== false,
    categoria: { id: Number(datos.categoriaId) },
  };
}

export async function crearServicio(datos) {
  return await pedir("servicios", "POST", cuerpoServicio(datos));
}

export async function actualizarServicio(id, datos) {
  return await pedir("servicios/" + id, "PUT", cuerpoServicio(datos));
}

export async function eliminarServicio(id) {
  return await pedir("servicios/" + id, "DELETE");
}

export async function obtenerCategorias() {
  return await leerLista("servicios/categorias");
}

export async function crearCategoria(nombre) {
  return await pedir("servicios/categorias", "POST", { nombre: nombre.trim() });
}

