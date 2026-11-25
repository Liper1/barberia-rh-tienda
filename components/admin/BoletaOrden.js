"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { obtenerOrdenPorId, cambiarEstadoOrden } from "@/data/ordenes";
import { obtenerSesion } from "@/data/sesion";
import { puede } from "@/lib/permisos";
import { formatearPrecio } from "@/lib/validaciones";
import { InsigniaEstado } from "./Insignias";

export default function BoletaOrden({ id }) {
  const [sesion, setSesion] = useState(null);
  const [orden, setOrden] = useState(null);
  const [cargado, setCargado] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const [esError, setEsError] = useState(false);

  useEffect(() => {
    async function cargarDatos() {
      setSesion(await obtenerSesion());
      setOrden(await obtenerOrdenPorId(id));
      setCargado(true);
    }
    cargarDatos();
  }, [id]);

  if (!cargado) {
    return <p>Cargando…</p>;
  }

  if (orden === null) {
    return (
      <div>
        <h1 className="h3">Orden no encontrada</h1>
        <Link href="/admin/ordenes">Volver a órdenes</Link>
      </div>
    );
  }

  async function cambiarEstado(e) {
    // El backend mueve los cupos: devuelve 409 si ya no alcanzan para sacarla de Rechazada
    const resultado = await cambiarEstadoOrden(orden.id, e.target.value);
    if (!resultado.ok) {
      setEsError(true);
      setMensaje(resultado.mensaje);
      return;
    }
    setOrden(resultado.datos);
    setEsError(false);
    setMensaje("Estado actualizado a " + resultado.datos.estado + ".");
  }

  const cliente = orden.cliente;

  let filas = [];
  orden.items.forEach((item) => {
    filas.push(
      <tr key={item.productoId}>
        <td>{item.nombre}</td>
        <td>{formatearPrecio(item.precio)}</td>
        <td>{item.cantidad}</td>
        <td className="text-end">{formatearPrecio(item.precio * item.cantidad)}</td>
      </tr>
    );
  });

  return (
    <div>
      <h1 className="h3 mb-1">Orden de compra #{orden.numero}</h1>
      <p className="text-muted">Fecha: {orden.fecha}</p>
      <div className="row g-3 mb-3">
        <div className="col-md-6">
          <h2 className="h5">Datos del cliente</h2>
          <p className="mb-0">
            {cliente.nombre} {cliente.apellidos}
          </p>
          <p className="mb-0">{cliente.correo}</p>
        </div>
        <div className="col-md-6">
          <h2 className="h5">Dirección</h2>
          <p className="mb-0">
            {cliente.calle}
            {cliente.departamento ? ", " + cliente.departamento : ""}
          </p>
          <p className="mb-0">
            {cliente.comuna}, {cliente.region}
          </p>
          {cliente.indicaciones && <p className="mb-0">Comentario: {cliente.indicaciones}</p>}
        </div>
      </div>
      <div className="table-responsive">
        <table className="table align-middle">
          <thead>
            <tr>
              <th>Servicio</th>
              <th>Precio</th>
              <th>Cantidad</th>
              <th className="text-end">Subtotal</th>
            </tr>
          </thead>
          <tbody>
            {filas}
          </tbody>
          <tfoot>
            <tr>
              <th colSpan={3} className="text-end">
                Total
              </th>
              <th className="text-end">{formatearPrecio(orden.total)}</th>
            </tr>
          </tfoot>
        </table>
      </div>
      <p>
        Estado actual: <InsigniaEstado estado={orden.estado} />
      </p>
      {orden.motivo && <p>Motivo: {orden.motivo}</p>}
      <div className="d-print-none">
        {mensaje && (
          <div className={"alert " + (esError ? "alert-danger" : "alert-success")} role="alert">
            {mensaje}
          </div>
        )}
        {puede(sesion, "cambiarEstadoOrden") && (
          <div className="col-md-4 px-0 mb-3">
            <label htmlFor="estado" className="form-label">
              Cambiar estado
            </label>
            <select id="estado" className="form-select" value={orden.estado} onChange={cambiarEstado}>
              <option value="Pagada">Pagada</option>
              <option value="Atendida">Atendida</option>
              <option value="Rechazada">Rechazada</option>
            </select>
          </div>
        )}
        <button type="button" className="btn btn-dark me-2" onClick={() => window.print()}>
          Imprimir
        </button>
        <Link href="/admin/ordenes" className="btn btn-outline-dark">
          Volver
        </Link>
      </div>
    </div>
  );
}
