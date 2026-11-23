import { avisarCambio } from "./api";
import { precioFinal } from "./productos";
import { formatearPrecio } from "@/lib/validaciones";

// El carrito se guarda en el localStorage del navegador (el backend no tiene carrito).
// Cada ítem: { id, productoId, nombre, precio, imagen, cantidad }. El id es el mismo productoId.
// El precio guardado es solo para mostrar: al comprar, el backend vuelve a calcular precios y total.
const CLAVE_CARRITO = "carrito";

// El backend acepta de 1 a 99 unidades de cada servicio por compra
export const MAXIMO_POR_SERVICIO = 99;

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
    if (existente.cantidad >= producto.stock || existente.cantidad >= MAXIMO_POR_SERVICIO) {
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
      nuevo.push({ ...item, cantidad: Math.min(cantidad, MAXIMO_POR_SERVICIO) });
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

// Pone el carrito al día con los servicios del backend: quita los que ya no existen
// y corrige el precio, así el total que se muestra es el que se va a cobrar.
// Devuelve la lista de avisos para mostrar al usuario.
export function sincronizarCarrito(productos) {
  const avisos = [];
  const nuevo = [];
  obtenerCarrito().forEach((item) => {
    let producto = null;
    productos.forEach((p) => {
      if (p.id === item.productoId) {
        producto = p;
      }
    });
    if (producto === null) {
      avisos.push(item.nombre + " ya no está disponible y se quitó del carrito.");
      return;
    }
    const precio = precioFinal(producto);
    if (precio !== item.precio) {
      avisos.push("El precio de " + producto.nombre + " cambió a " + formatearPrecio(precio) + ".");
    }
    nuevo.push({
      ...item,
      nombre: producto.nombre,
      imagen: producto.imagen,
      precio: precio,
      cantidad: Math.min(item.cantidad, MAXIMO_POR_SERVICIO),
    });
  });
  guardarCarrito(nuevo);
  return avisos;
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
