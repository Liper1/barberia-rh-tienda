"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { obtenerCliente } from "@/data/clientes";
import {
  obtenerCitasDeCliente,
  ordenarPorFecha,
  nombreEstado,
  nombreServicioDeCita,
  nombreBarberoDeCita,
  formatearFechaHora,
} from "@/data/citas";
import MensajeError from "@/components/tienda/MensajeError";
import { InsigniaEstado } from "./Insignias";

export default function DetalleCliente({ id }) {
  const [cliente, setCliente] = useState(null);
  const [citas, setCitas] = useState([]);
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    async function cargarDatos() {
      const resultado = await obtenerCliente(id);
      if (resultado.ok) {
        setCliente(resultado.datos);
        setCitas(ordenarPorFecha(await obtenerCitasDeCliente(id)));
      } else {
        setError(resultado.mensaje);
      }
      setCargando(false);
    }
    cargarDatos();
  }, [id]);

  if (cargando) {
    return <p>Cargando…</p>;
  }
  if (cliente === null) {
    return (
      <div>
        <MensajeError mensaje={error || "No existe el cliente."} />
        <Link href="/admin/clientes">Volver a los clientes</Link>
      </div>
    );
  }

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
        <h1 className="h3 mb-0">
          {cliente.nombres} {cliente.apellidos}
        </h1>
        <Link href="/admin/clientes" className="btn btn-outline-dark btn-sm">
          Volver
        </Link>
      </div>
      <dl className="row col-12 col-lg-6">
        <dt className="col-4">RUT</dt>
        <dd className="col-8">{cliente.rut}</dd>
        <dt className="col-4">Correo</dt>
        <dd className="col-8">{cliente.email || "—"}</dd>
        <dt className="col-4">Teléfono</dt>
        <dd className="col-8">{cliente.telefono || "—"}</dd>
      </dl>
      <h2 className="h5">Citas</h2>
      {citas.length === 0 ? (
        <p className="text-body-secondary">Sin citas.</p>
      ) : (
        <table className="table align-middle">
          <tbody>
            {citas.map((cita) => (
              <tr key={cita.id}>
                <td>
                  <Link href={"/admin/citas/" + cita.id}>{formatearFechaHora(cita.fechaHora)}</Link>
                </td>
                <td>{nombreServicioDeCita(cita)}</td>
                <td>{nombreBarberoDeCita(cita)}</td>
                <td>
                  <InsigniaEstado estado={nombreEstado(cita)} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
