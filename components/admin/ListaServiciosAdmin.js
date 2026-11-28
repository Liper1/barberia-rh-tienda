"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { obtenerSesion } from "@/data/sesion";
import { puede } from "@/lib/permisos";
import { obtenerServicios, eliminarServicio, nombreCategoria } from "@/data/servicios";
import { formatearPrecio } from "@/lib/validaciones";

export default function ListaServiciosAdmin() {
  const [servicios, setServicios] = useState([]);
  const [puedeEditar, setPuedeEditar] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [mensaje, setMensaje] = useState("");
  const [esError, setEsError] = useState(false);

  useEffect(() => {
    async function cargarDatos() {
      setPuedeEditar(puede(obtenerSesion(), "editarServicios"));
      setServicios(await obtenerServicios());
      setCargando(false);
    }
    cargarDatos();
  }, []);

  async function eliminar(servicio) {
    if (!window.confirm("¿Seguro que quieres eliminar " + servicio.nombre + "?")) {
      return;
    }
    const resultado = await eliminarServicio(servicio.id);
    if (!resultado.ok) {
      setEsError(true);
      setMensaje(resultado.mensaje);
      return;
    }
    setServicios(await obtenerServicios());
    setEsError(false);
    setMensaje("Servicio eliminado: " + servicio.nombre + ".");
  }

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
        <h1 className="h3 mb-0">Servicios</h1>
        {puedeEditar && (
          <Link href="/admin/servicios/nuevo" className="btn btn-primary">
            Nuevo servicio
          </Link>
        )}
      </div>
      {mensaje && <div className={"alert " + (esError ? "alert-danger" : "alert-success")}>{mensaje}</div>}
      {cargando && <p>Cargando…</p>}
      {!cargando && servicios.length === 0 && <p>No hay servicios.</p>}
      {servicios.length > 0 && (
        <div className="table-responsive">
          <table className="table table-striped align-middle">
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Categoría</th>
                <th>Duración</th>
                <th className="text-end">Precio</th>
                <th>Activo</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {servicios.map((servicio) => (
                <tr key={servicio.id}>
                  <td>{servicio.nombre}</td>
                  <td>{nombreCategoria(servicio)}</td>
                  <td>{servicio.duracion} min</td>
                  <td className="text-end">{formatearPrecio(servicio.precio)}</td>
                  <td>{servicio.activo === false ? "No" : "Sí"}</td>
                  <td className="text-nowrap">
                    <Link href={"/admin/servicios/" + servicio.id} className="btn btn-sm btn-outline-dark me-1">
                      Ver
                    </Link>
                    {puedeEditar && (
                      <>
                        <Link href={"/admin/servicios/" + servicio.id + "/editar"} className="btn btn-sm btn-outline-primary me-1">
                          Editar
                        </Link>
                        <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => eliminar(servicio)}>
                          Eliminar
                        </button>
                      </>
                    )}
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
