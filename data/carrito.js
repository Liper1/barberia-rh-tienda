import { avisarCambio } from "./api";
import { precioFinal } from "./productos";

// El carrito se guarda en el localStorage del navegador (el backend no tiene carrito).
// Cada ítem: { id, productoId, nombre, precio, imagen, cantidad }. El id es el mismo productoId.
// El precio guardado es solo para mostrar: al comprar, el backend vuelve a calcular precios y total.
const CLAVE_CARRITO = "carrito";

export function obtenerCarrito() {
  if (typeof window === "undefined") {
    return [];
  }
  try {
    const carrito = JSON.parse(localStorage.getItem(CLAVE_CARRITO));
    return Array.isArray(carrito) ? carrito : [];
  } catch (error) {
    return [];
  }
}

function guardarCarrito(carrito) {
  localStorage.setItem(CLAVE_CARRITO, JSON.stringify(carrito));
  avisarCambio("carrito");
  return carrito;
}

function buscarItem(carrito, productoId) {
  let encontrado = null;
  carrito.forEach((item) => {
    if (item.productoId === productoId) {
      encontrado = item;
    }
  });
  return encontrado;
}

export function agregarAlCarrito(producto) {
  const carrito = obtenerCarrito();
  const existente = buscarItem(carrito, producto.id);
  if (existente !== null) {
    if (existente.cantidad >= producto.stock) {
      return carrito;
    }
    existente.cantidad = existente.cantidad + 1;
  } else {
    if (producto.stock <= 0) {
      return carrito;
    }
    carrito.push({
      id: producto.id,
      productoId: producto.id,
      nombre: producto.nombre,
      precio: precioFinal(producto),
      imagen: producto.imagen,
      cantidad: 1,
    });
  }
  return guardarCarrito(carrito);
}

export function cambiarCantidad(id, cantidad) {
  const carrito = obtenerCarrito();
  const nuevo = [];
  carrito.forEach((item) => {
    if (item.id !== id) {
      nuevo.push(item);
    } else if (cantidad > 0) {
      nuevo.push({ ...item, cantidad: cantidad });
    }
  });
  return guardarCarrito(nuevo);
}

export function quitarDelCarrito(id) {
  return cambiarCantidad(id, 0);
}

export function vaciarCarrito() {
  return guardarCarrito([]);
}

// Se usa cuando el administrador elimina un servicio
export function quitarServicioDelCarrito(productoId) {
  const nuevo = [];
  obtenerCarrito().forEach((item) => {
    if (item.productoId !== productoId) {
      nuevo.push(item);
    }
  });
  guardarCarrito(nuevo);
}

export function calcularTotal(carrito) {
  let total = 0;
  carrito.forEach((item) => {
    total = total + item.precio * item.cantidad;
  });
  return total;
}

export function contarUnidades(carrito) {
  let unidades = 0;
  carrito.forEach((item) => {
    unidades = unidades + item.cantidad;
  });
  return unidades;
}
