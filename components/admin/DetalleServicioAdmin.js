"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { obtenerSesion } from "@/data/sesion";
import { puede } from "@/lib/permisos";
import { obtenerServicio, imagenDeServicio, nombreCategoria } from "@/data/servicios";
import { formatearPrecio } from "@/lib/validaciones";

export default function DetalleServicioAdmin({ id }) {
  const [servicio, setServicio] = useState(null);
  const [puedeEditar, setPuedeEditar] = useState(false);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    async function cargarDatos() {
      setPuedeEditar(puede(obtenerSesion(), "editarServicios"));
      setServicio(await obtenerServicio(id));
      setCargando(false);
    }
    cargarDatos();
  }, [id]);

  if (cargando) {
    return <p>Cargando…</p>;
  }
  if (servicio === null) {
    return (
      <div>
        <p>No existe el servicio.</p>
        <Link href="/admin/servicios">Volver a los servicios</Link>
      </div>
    );
  }

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
        <h1 className="h3 mb-0">{servicio.nombre}</h1>
        <div className="d-flex gap-2">
          {puedeEditar && (
            <Link href={"/admin/servicios/" + servicio.id + "/editar"} className="btn btn-primary btn-sm">
              Editar
            </Link>
          )}
          <Link href="/admin/servicios" className="btn btn-outline-dark btn-sm">
            Volver
          </Link>
        </div>
      </div>
      <div className="row g-4">
        <div className="col-12 col-md-4">
          <img src={imagenDeServicio(servicio.nombre)} alt={servicio.nombre} className="img-fluid" width="400" height="300" />
        </div>
        <div className="col-12 col-md-8">
          <dl className="row">
            <dt className="col-4">Categoría</dt>
            <dd className="col-8">{nombreCategoria(servicio)}</dd>
            <dt className="col-4">Precio</dt>
            <dd className="col-8">{formatearPrecio(servicio.precio)}</dd>
            <dt className="col-4">Duración</dt>
            <dd className="col-8">{servicio.duracion} min</dd>
            <dt className="col-4">Activo</dt>
            <dd className="col-8">{servicio.activo === false ? "No" : "Sí"}</dd>
            <dt className="col-4">Descripción</dt>
            <dd className="col-8">{servicio.descripcion || "—"}</dd>
          </dl>
        </div>
      </div>
    </div>
  );
}
