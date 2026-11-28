"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { obtenerPago, nombreEstadoPago } from "@/data/pagos";
import { formatearFechaHora } from "@/data/citas";
import { formatearPrecio } from "@/lib/validaciones";
import MensajeError from "@/components/tienda/MensajeError";
import { InsigniaEstado } from "./Insignias";

export default function DetallePago({ id }) {
  const [pago, setPago] = useState(null);
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    async function cargarDatos() {
      const resultado = await obtenerPago(id);
      if (resultado.ok) {
        setPago(resultado.datos);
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
  if (pago === null) {
    return (
      <div>
        <MensajeError mensaje={error || "No existe el pago."} />
        <Link href="/admin/pagos">Volver a los pagos</Link>
      </div>
    );
  }

  return (
    <div className="col-12 col-lg-6">
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
        <h1 className="h3 mb-0">Pago n.º {pago.id}</h1>
        <Link href="/admin/pagos" className="btn btn-outline-dark btn-sm">
          Volver
        </Link>
      </div>
      <dl className="row">
        <dt className="col-5">Estado</dt>
        <dd className="col-7">
          <InsigniaEstado estado={nombreEstadoPago(pago)} />
        </dd>
        <dt className="col-5">Monto</dt>
        <dd className="col-7">{formatearPrecio(pago.monto)}</dd>
        <dt className="col-5">Fecha</dt>
        <dd className="col-7">{formatearFechaHora(pago.fechaPago)}</dd>
        <dt className="col-5">Medio de pago</dt>
        <dd className="col-7">{pago.metodoPago ? pago.metodoPago.nombre : "—"}</dd>
        <dt className="col-5">Cita</dt>
        <dd className="col-7">
          <Link href={"/admin/citas/" + pago.citaId}>Cita n.º {pago.citaId}</Link>
        </dd>
        <dt className="col-5">Observaciones</dt>
        <dd className="col-7">{pago.observaciones || "—"}</dd>
      </dl>
    </div>
  );
}
