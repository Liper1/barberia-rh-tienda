"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { obtenerBarberos, eliminarBarbero, nombreBarbero } from "@/data/barberos";

export default function ListaBarberosAdmin() {
  const [barberos, setBarberos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [mensaje, setMensaje] = useState("");
  const [esError, setEsError] = useState(false);

  useEffect(() => {
    async function cargarDatos() {
      setBarberos(await obtenerBarberos());
      setCargando(false);
    }
    cargarDatos();
  }, []);

  async function eliminar(barbero) {
    if (!window.confirm("¿Seguro que quieres eliminar a " + nombreBarbero(barbero) + "?")) {
      return;
    }
    const resultado = await eliminarBarbero(barbero.id);
    if (!resultado.ok) {
      setEsError(true);
      setMensaje(resultado.mensaje);
      return;
    }
    setBarberos(await obtenerBarberos());
    setEsError(false);
    setMensaje("Barbero eliminado: " + nombreBarbero(barbero) + ".");
  }

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
        <h1 className="h3 mb-0">Barberos</h1>
        <Link href="/admin/barberos/nuevo" className="btn btn-primary">
          Nuevo barbero
        </Link>
      </div>
      {mensaje && <div className={"alert " + (esError ? "alert-danger" : "alert-success")}>{mensaje}</div>}
      {cargando && <p>Cargando…</p>}
      {barberos.length > 0 && (
        <div className="table-responsive">
          <table className="table table-striped align-middle">
            <thead>
              <tr>
                <th>Nombre</th>
                <th>RUT</th>
                <th>Contacto</th>
                <th>Especialidad</th>
                <th>Activo</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {barberos.map((barbero) => (
                <tr key={barbero.id}>
                  <td>{nombreBarbero(barbero)}</td>
                  <td>{barbero.rut}</td>
                  <td>
                    {barbero.email}
                    {barbero.telefono ? <span className="d-block small text-body-secondary">{barbero.telefono}</span> : null}
                  </td>
                  <td>{barbero.especialidad ? barbero.especialidad.nombre : "—"}</td>
                  <td>{barbero.activo === false ? "No" : "Sí"}</td>
                  <td className="text-nowrap">
                    <Link href={"/admin/barberos/" + barbero.id} className="btn btn-sm btn-outline-primary me-1">
                      Editar y horario
                    </Link>
                    <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => eliminar(barbero)}>
                      Eliminar
                    </button>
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
