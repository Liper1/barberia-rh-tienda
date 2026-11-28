"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { obtenerPagos, nombreEstadoPago } from "@/data/pagos";
import { formatearFechaHora } from "@/data/citas";
import { formatearPrecio } from "@/lib/validaciones";
import { InsigniaEstado } from "./Insignias";

export default function ListaPagos() {
  const [pagos, setPagos] = useState([]);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    async function cargarDatos() {
      const lista = await obtenerPagos();
      setPagos([...lista].sort((a, b) => b.id - a.id));
      setCargando(false);
    }
    cargarDatos();
  }, []);

  return (
    <div>
      <h1 className="h3 mb-3">Pagos</h1>
      {cargando && <p>Cargando…</p>}
      {!cargando && pagos.length === 0 && <p>No hay pagos.</p>}
      {pagos.length > 0 && (
        <div className="table-responsive">
          <table className="table table-striped align-middle">
            <thead>
              <tr>
                <th>N.º</th>
                <th>Fecha</th>
                <th>Cita</th>
                <th>Medio</th>
                <th className="text-end">Monto</th>
                <th>Estado</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {pagos.map((pago) => (
                <tr key={pago.id}>
                  <td>{pago.id}</td>
                  <td className="text-nowrap">{formatearFechaHora(pago.fechaPago)}</td>
                  <td>
                    <Link href={"/admin/citas/" + pago.citaId}>Cita n.º {pago.citaId}</Link>
                  </td>
                  <td>{pago.metodoPago ? pago.metodoPago.nombre : "—"}</td>
                  <td className="text-end">{formatearPrecio(pago.monto)}</td>
                  <td>
                    <InsigniaEstado estado={nombreEstadoPago(pago)} />
                  </td>
                  <td>
                    <Link href={"/admin/pagos/" + pago.id} className="btn btn-sm btn-outline-primary">
                      Ver
                    </Link>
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
