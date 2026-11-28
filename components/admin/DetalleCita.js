"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { obtenerSesion } from "@/data/sesion";
import { puede } from "@/lib/permisos";
import {
  obtenerCita,
  obtenerEstadosCita,
  cambiarEstadoCita,
  nombreEstado,
  nombreServicioDeCita,
  nombreBarberoDeCita,
  nombreClienteDeCita,
  formatearFechaHora,
  estadoDeCita,
} from "@/data/citas";
import { obtenerPagosDeCita, nombreEstadoPago } from "@/data/pagos";
import { formatearPrecio } from "@/lib/validaciones";
import MensajeError from "@/components/tienda/MensajeError";
import { InsigniaEstado } from "./Insignias";

export default function DetalleCita({ id }) {
  const [cita, setCita] = useState(null);
  const [pagos, setPagos] = useState([]);
  const [estados, setEstados] = useState([]);
  const [puedeCambiar, setPuedeCambiar] = useState(false);
  const [nuevoEstado, setNuevoEstado] = useState("");
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    async function cargarDatos() {
      const sesion = obtenerSesion();
      const permiso = puede(sesion, "cambiarEstadoCita");
      setPuedeCambiar(permiso);
      const resultado = await obtenerCita(id);
      if (resultado.ok) {
        setCita(resultado.datos);
        setNuevoEstado(estadoDeCita(resultado.datos) ? String(estadoDeCita(resultado.datos).id) : "");
        setPagos(await obtenerPagosDeCita(id));
      } else {
        setError(resultado.mensaje);
      }
      if (permiso) {
        setEstados(await obtenerEstadosCita());
      }
      setCargando(false);
    }
    cargarDatos();
  }, [id]);

  async function guardarEstado() {
    setError("");
    setAviso("");
    const resultado = await cambiarEstadoCita(id, nuevoEstado);
    if (!resultado.ok) {
      setError(resultado.mensaje);
      return;
    }
    const recargada = await obtenerCita(id);
    if (recargada.ok) {
      setCita(recargada.datos);
    }
    setAviso("Estado actualizado.");
  }

  if (cargando) {
    return <p>Cargando…</p>;
  }
  if (cita === null) {
    return (
      <div>
        <MensajeError mensaje={error || "No existe la cita."} />
        <Link href="/admin/citas">Volver a las citas</Link>
      </div>
    );
  }

  const cliente = cita.datosCliente || {};

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
        <h1 className="h3 mb-0">Cita n.º {cita.id}</h1>
        <Link href="/admin/citas" className="btn btn-outline-dark btn-sm">
          Volver
        </Link>
      </div>
      <MensajeError mensaje={error} />
      {aviso && <div className="alert alert-success">{aviso}</div>}
      <div className="row g-4">
        <div className="col-12 col-lg-6">
          <dl className="row mb-0">
            <dt className="col-5">Fecha y hora</dt>
            <dd className="col-7">{formatearFechaHora(cita.fechaHora)}</dd>
            <dt className="col-5">Estado</dt>
            <dd className="col-7">
              <InsigniaEstado estado={nombreEstado(cita)} />
            </dd>
            <dt className="col-5">Servicio</dt>
            <dd className="col-7">
              {nombreServicioDeCita(cita)}
              {cita.datosServicio && cita.datosServicio.precio ? " · " + formatearPrecio(cita.datosServicio.precio) : ""}
              {cita.datosServicio && cita.datosServicio.duracion ? " · " + cita.datosServicio.duracion + " min" : ""}
            </dd>
            <dt className="col-5">Barbero</dt>
            <dd className="col-7">{nombreBarberoDeCita(cita)}</dd>
            <dt className="col-5">Cliente</dt>
            <dd className="col-7">{nombreClienteDeCita(cita)}</dd>
            <dt className="col-5">Contacto</dt>
            <dd className="col-7">
              {cliente.email || "—"}
              {cliente.telefono ? " · " + cliente.telefono : ""}
            </dd>
            <dt className="col-5">Comentario</dt>
            <dd className="col-7">{cita.observaciones || "—"}</dd>
          </dl>
          {puedeCambiar && estados.length > 0 && (
            <div className="d-flex gap-2 align-items-center mt-3">
              <label htmlFor="estado" className="form-label mb-0 text-nowrap">
                Cambiar estado
              </label>
              <select id="estado" className="form-select w-auto" value={nuevoEstado} onChange={(e) => setNuevoEstado(e.target.value)}>
                {estados.map((estado) => (
                  <option key={estado.id} value={estado.id}>
                    {estado.nombre}
                  </option>
                ))}
              </select>
              <button type="button" className="btn btn-primary" onClick={guardarEstado}>
                Guardar
              </button>
            </div>
          )}
        </div>
        <div className="col-12 col-lg-6">
          <h2 className="h5">Pagos de la cita</h2>
          {pagos.length === 0 ? (
            <p className="text-body-secondary">Sin pagos.</p>
          ) : (
            <ul className="list-unstyled">
              {pagos.map((pago) => (
                <li key={pago.id} className="mb-2">
                  <Link href={"/admin/pagos/" + pago.id}>Pago n.º {pago.id}</Link> · {formatearPrecio(pago.monto)} ·{" "}
                  <InsigniaEstado estado={nombreEstadoPago(pago)} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
