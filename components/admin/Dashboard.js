"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import {
  obtenerCitas,
  ordenarPorFecha,
  nombreEstado,
  nombreServicioDeCita,
  nombreBarberoDeCita,
  nombreClienteDeCita,
  formatearFechaHora,
  ESTADOS_CITA,
  ahoraLocal,
} from "@/data/citas";
import { obtenerPagos, pagoAprobado } from "@/data/pagos";
import { formatearPrecio } from "@/lib/validaciones";
import { InsigniaEstado } from "./Insignias";

export default function Dashboard() {
  const [citas, setCitas] = useState([]);
  const [pagos, setPagos] = useState([]);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    async function cargarDatos() {
      const [listaCitas, listaPagos] = await Promise.all([obtenerCitas(), obtenerPagos()]);
      setCitas(listaCitas);
      setPagos(listaPagos);
      setCargando(false);
    }
    cargarDatos();
  }, []);

  if (cargando) {
    return <p>Cargando…</p>;
  }

  const ahora = ahoraLocal();
  const proximas = ordenarPorFecha(
    citas.filter((c) => String(c.fechaHora) >= ahora && nombreEstado(c) !== "Cancelada"),
    false
  ).slice(0, 5);
  const aprobados = pagos.filter(pagoAprobado);
  const recaudado = aprobados.reduce((suma, pago) => suma + Number(pago.monto || 0), 0);

  return (
    <div>
      <h1 className="h3 mb-4">Dashboard</h1>
      <div className="row g-4 mb-5">
        <div className="col-12 col-lg-6">
          <h2 className="h5">Citas por estado</h2>
          <table className="table table-sm mb-0">
            <tbody>
              {ESTADOS_CITA.map((estado) => (
                <tr key={estado}>
                  <td>
                    <InsigniaEstado estado={estado} />
                  </td>
                  <td className="text-end fw-bold">{citas.filter((c) => nombreEstado(c) === estado).length}</td>
                </tr>
              ))}
              <tr>
                <td>Total</td>
                <td className="text-end fw-bold">{citas.length}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div className="col-12 col-lg-6">
          <h2 className="h5">Pagos</h2>
          <p className="mb-1">
            Recaudado con pagos aprobados: <span className="fw-bold">{formatearPrecio(recaudado)}</span>
          </p>
          <p className="mb-0">
            {aprobados.length} pagados y {pagos.length - aprobados.length} rechazados u otros.{" "}
            <Link href="/admin/pagos">Ver pagos</Link>
          </p>
        </div>
      </div>
      <h2 className="h5">Próximas citas</h2>
      {proximas.length === 0 ? (
        <p className="text-body-secondary">No hay citas próximas.</p>
      ) : (
        <div className="table-responsive">
          <table className="table align-middle">
            <tbody>
              {proximas.map((cita) => (
                <tr key={cita.id}>
                  <td className="text-nowrap">
                    <Link href={"/admin/citas/" + cita.id}>{formatearFechaHora(cita.fechaHora)}</Link>
                  </td>
                  <td>{nombreClienteDeCita(cita)}</td>
                  <td>{nombreServicioDeCita(cita)}</td>
                  <td>{nombreBarberoDeCita(cita)}</td>
                  <td>
                    <InsigniaEstado estado={nombreEstado(cita)} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
