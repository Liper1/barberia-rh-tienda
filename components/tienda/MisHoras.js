"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { obtenerSesion } from "@/data/sesion";
import { puede } from "@/lib/permisos";
import {
  obtenerCitasSegunSesion,
  ordenarPorFecha,
  nombreEstado,
  nombreServicioDeCita,
  nombreBarberoDeCita,
  formatearFechaHora,
  ESTADO_PENDIENTE,
} from "@/data/citas";
import { obtenerPagos, ultimoPagoPorCita, nombreEstadoPago } from "@/data/pagos";
import { formatearPrecio } from "@/lib/validaciones";
import { InsigniaEstado } from "@/components/admin/Insignias";

export default function MisHoras() {
  const [sesion, setSesion] = useState(null);
  const [citas, setCitas] = useState([]);
  const [pagos, setPagos] = useState({});
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    async function cargarDatos() {
      const sesionLeida = obtenerSesion();
      if (sesionLeida === null) {
        window.location.href = "/login?volver=/mis-horas";
        return;
      }
      setSesion(sesionLeida);
      if (puede(sesionLeida, "verMisHoras")) {
        const [listaCitas, listaPagos] = await Promise.all([obtenerCitasSegunSesion(sesionLeida), obtenerPagos()]);
        setCitas(ordenarPorFecha(listaCitas));
        setPagos(ultimoPagoPorCita(listaPagos));
      }
      setCargando(false);
    }
    cargarDatos();
  }, []);

  if (cargando) {
    return <p>Cargando…</p>;
  }
  if (!puede(sesion, "verMisHoras")) {
    return <div className="alert alert-warning">Esta página es para clientes. Las citas se revisan en el panel.</div>;
  }
  if (citas.length === 0) {
    return (
      <div>
        <p>Todavía no tienes horas agendadas.</p>
        <Link href="/agendar" className="btn btn-primary">
          Agendar una hora
        </Link>
      </div>
    );
  }

  return (
    <div className="table-responsive">
      <table className="table align-middle">
        <thead>
          <tr>
            <th>Fecha y hora</th>
            <th>Servicio</th>
            <th>Barbero</th>
            <th>Estado</th>
            <th>Pago</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {citas.map((cita) => {
            const pago = pagos[cita.id];
            return (
              <tr key={cita.id}>
                <td className="text-nowrap">{formatearFechaHora(cita.fechaHora)}</td>
                <td>
                  {nombreServicioDeCita(cita)}
                  {cita.datosServicio && cita.datosServicio.precio ? (
                    <span className="d-block small text-body-secondary">{formatearPrecio(cita.datosServicio.precio)}</span>
                  ) : null}
                </td>
                <td>{nombreBarberoDeCita(cita)}</td>
                <td>
                  <InsigniaEstado estado={nombreEstado(cita)} />
                </td>
                <td>{pago ? <InsigniaEstado estado={nombreEstadoPago(pago)} /> : <span className="text-body-secondary small">Sin pago</span>}</td>
                <td className="text-end">
                  {nombreEstado(cita) === ESTADO_PENDIENTE && (
                    <Link href={"/pagar/" + cita.id} className="btn btn-sm btn-primary">
                      Pagar
                    </Link>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
