"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { crearOrden } from "@/data/ordenes";
import { obtenerCarrito, vaciarCarrito, calcularTotal, sincronizarCarrito } from "@/data/carrito";
import { obtenerProductos } from "@/data/productos";
import { obtenerSesion } from "@/data/sesion";
import { obtenerUsuarioActual } from "@/data/auth";
import { puede } from "@/lib/permisos";
import { formatearPrecio } from "@/lib/validaciones";
import FormularioCheckout from "@/components/tienda/FormularioCheckout";

export default function Checkout() {
  const [carrito, setCarrito] = useState([]);
  const [sesion, setSesion] = useState(null);
  const [datosIniciales, setDatosIniciales] = useState(null);
  const [procesando, setProcesando] = useState(false);
  const [avisos, setAvisos] = useState([]);

  useEffect(() => {
    async function cargarDatos() {
      // Precios y servicios al día con el backend (si no se pudo leer el catálogo, no se toca el carrito)
      const productos = await obtenerProductos();
      if (productos.length > 0) {
        setAvisos(sincronizarCarrito(productos));
      }
      setCarrito(await obtenerCarrito());
      const sesionActual = await obtenerSesion();
      setSesion(sesionActual);
      if (sesionActual !== null) {
        // Precarga el formulario con los datos de la cuenta
        const usuario = await obtenerUsuarioActual();
        if (usuario !== null) {
          setDatosIniciales({
            nombre: usuario.nombre,
            apellidos: usuario.apellidos,
            correo: usuario.correo,
            region: usuario.region,
            comuna: usuario.comuna,
            calle: usuario.direccion,
          });
          return;
        }
      }
      setDatosIniciales({});
    }
    cargarDatos();
  }, []);

  // Devuelve el error del backend para que el formulario lo muestre, o redirige si la compra quedó registrada
  async function confirmar(datos) {
    if (procesando) {
      return null;
    }
    setProcesando(true);
    const cliente = {
      nombre: datos.nombre.trim(),
      apellidos: datos.apellidos.trim(),
      correo: datos.correo.trim().toLowerCase(),
      region: datos.region,
      comuna: datos.comuna,
      calle: datos.calle.trim(),
      departamento: (datos.departamento || "").trim(),
      indicaciones: (datos.indicaciones || "").trim(),
    };
    const resultado = await crearOrden(cliente, carrito, datos.tarjeta);
    if (!resultado.ok) {
      setProcesando(false);
      return resultado;
    }
    // El backend responde 201 aunque el pago se rechace: la boleta viene con estado "Rechazada" y el motivo
    const boleta = resultado.datos;
    if (boleta.estado === "Pagada") {
      vaciarCarrito();
      window.location.href = "/compra/exitosa/" + boleta.id;
    } else {
      window.location.href = "/compra/error/" + boleta.id;
    }
    return null;
  }

  if (datosIniciales === null) {
    return <div className="container py-5"><p>Cargando...</p></div>;
  }

  if (carrito.length === 0) {
    return (
      <div className="container py-5">
        <h1>Checkout</h1>
        {avisos.length > 0 && <p className="alert alert-warning">{avisos.join(" ")}</p>}
        <p>Tu carrito está vacío. <Link href="/productos">Ver servicios</Link></p>
      </div>
    );
  }

  // Comprar exige una cuenta: al iniciar sesión se vuelve a esta página
  if (sesion === null) {
    return (
      <div className="container py-5">
        <h1 className="mb-3">Checkout</h1>
        <p>Para pagar necesitas iniciar sesión. Tu carrito se mantiene.</p>
        <div className="d-flex flex-wrap gap-2">
          <Link href="/login?volver=/checkout" className="btn btn-primary">Iniciar sesión</Link>
          <Link href="/registro?volver=/checkout" className="btn btn-outline-primary">Crear cuenta</Link>
        </div>
      </div>
    );
  }

  if (!puede(sesion, "comprar")) {
    return (
      <div className="container py-5">
        <h1 className="mb-3">Checkout</h1>
        <p>Tu cuenta de {sesion.tipo} no puede realizar compras en la tienda.</p>
      </div>
    );
  }

  const listaAvisos = [];
  avisos.forEach((aviso) => {
    listaAvisos.push(<li key={aviso}>{aviso}</li>);
  });

  const lineas = [];
  carrito.forEach((item) => {
    lineas.push(
      <li className="list-group-item d-flex justify-content-between" key={item.id}>
        <span>{item.nombre} x {item.cantidad}</span>
        <span>{formatearPrecio(item.precio * item.cantidad)}</span>
      </li>
    );
  });

  return (
    <div className="container py-5">
      <h1 className="mb-4">Checkout</h1>
      {avisos.length > 0 && (
        <div className="alert alert-warning" role="status">
          <p className="fw-bold mb-1">Actualizamos tu carrito</p>
          <ul className="mb-0">{listaAvisos}</ul>
        </div>
      )}
      <div className="row g-4">
        <div className="col-12 col-lg-7">
          {procesando && <p className="alert alert-info">Procesando el pago...</p>}
          <FormularioCheckout datosIniciales={datosIniciales} onConfirmar={confirmar} />
        </div>
        <div className="col-12 col-lg-5">
          <h2 className="h5">Resumen del carrito</h2>
          <ul className="list-group mb-3">
            {lineas}
            <li className="list-group-item d-flex justify-content-between fw-bold">
              <span>Total</span>
              <span>{formatearPrecio(calcularTotal(carrito))}</span>
            </li>
          </ul>
          <Link href="/carrito">Modificar carrito</Link>
        </div>
      </div>
    </div>
  );
}
