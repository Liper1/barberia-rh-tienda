import {
  obtenerCarrito,
  agregarAlCarrito,
  quitarServicioDelCarrito,
  cambiarCantidad,
  quitarDelCarrito,
  calcularTotal,
  contarUnidades,
  vaciarCarrito,
  sincronizarCarrito,
  MAXIMO_POR_SERVICIO,
} from "@/data/carrito";
import { productosPrueba } from "../datos-prueba";

describe("data/carrito.js (carrito guardado en localStorage)", () => {
  const degradado = productosPrueba[0];
  const barba = productosPrueba[1];
  const sinCupos = productosPrueba[2];

  beforeEach(() => {
    localStorage.clear();
    spyOn(window, "fetch");
  });

  it("agrega un ítem nuevo con el precio de oferta y cantidad 1, sin llamar a la API", () => {
    const carrito = agregarAlCarrito(degradado);

    expect(carrito.length).toBe(1);
    expect(carrito[0].productoId).toBe(degradado.id);
    expect(carrito[0].precio).toBe(7000);
    expect(carrito[0].cantidad).toBe(1);
    expect(window.fetch).not.toHaveBeenCalled();
  });

  it("queda guardado en el navegador (se mantiene al recargar)", () => {
    agregarAlCarrito(degradado);

    const guardado = JSON.parse(localStorage.getItem("carrito"));
    expect(guardado[0].nombre).toBe("Corte degradado");
    expect(obtenerCarrito()).toEqual(guardado);
  });

  it("si ya está en el carrito, suma uno a la cantidad", () => {
    agregarAlCarrito(barba);
    const carrito = agregarAlCarrito(barba);

    expect(carrito.length).toBe(1);
    expect(carrito[0].cantidad).toBe(2);
  });

  it("no deja pasar de los cupos ni agregar servicios sin cupos", () => {
    for (let i = 0; i < 5; i++) {
      agregarAlCarrito(barba);
    }
    const carrito = agregarAlCarrito(sinCupos);

    expect(carrito.length).toBe(1);
    expect(carrito[0].cantidad).toBe(barba.stock);
  });

  it("calcula total y unidades, y quita el ítem cuando la cantidad llega a 0", () => {
    agregarAlCarrito(degradado);
    let carrito = agregarAlCarrito(barba);
    carrito = cambiarCantidad(carrito[0].id, 3);

    expect(contarUnidades(carrito)).toBe(4);
    expect(calcularTotal(carrito)).toBe(7000 * 3 + 4500);

    carrito = quitarDelCarrito(carrito[1].id);
    expect(carrito.length).toBe(1);
    expect(carrito[0].productoId).toBe(degradado.id);

    quitarServicioDelCarrito(degradado.id);
    expect(obtenerCarrito().length).toBe(0);
  });

  it("vaciarCarrito deja la lista vacía y avisa el cambio a la barra", () => {
    spyOn(window, "dispatchEvent");
    agregarAlCarrito(degradado);

    expect(vaciarCarrito()).toEqual([]);
    expect(obtenerCarrito()).toEqual([]);
    expect(window.dispatchEvent.calls.mostRecent().args[0].type).toBe("cambio-carrito");
  });

  it("no deja pasar de 99 unidades por servicio aunque haya más cupos", () => {
    const conMuchosCupos = { ...degradado, stock: 500 };
    for (let i = 0; i < 120; i++) {
      agregarAlCarrito(conMuchosCupos);
    }
    expect(obtenerCarrito()[0].cantidad).toBe(MAXIMO_POR_SERVICIO);

    const carrito = cambiarCantidad(conMuchosCupos.id, 150);
    expect(carrito[0].cantidad).toBe(99);
  });

  it("sincronizarCarrito corrige precios, quita los servicios que ya no existen y avisa", () => {
    agregarAlCarrito(degradado);
    agregarAlCarrito(barba);
    const delBackend = [{ ...degradado, precioOferta: 6500 }];

    const avisos = sincronizarCarrito(delBackend);

    const carrito = obtenerCarrito();
    expect(carrito.length).toBe(1);
    expect(carrito[0].precio).toBe(6500);
    expect(avisos).toEqual(["El precio de Corte degradado cambió a $6.500.", "Arreglo de barba ya no está disponible y se quitó del carrito."]);
  });

  it("si lo guardado no es una lista válida, devuelve un carrito vacío", () => {
    localStorage.setItem("carrito", "{roto");

    expect(obtenerCarrito()).toEqual([]);
  });
});
